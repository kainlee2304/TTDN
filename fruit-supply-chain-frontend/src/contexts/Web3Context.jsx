import React, { createContext, useContext, useState, useEffect } from "react";
import Web3 from "web3";
import contractData from "../contracts/FruitSupplyChain.json";
import governmentRegulatorData from "../contracts/GovernmentRegulator.json";

const Web3Context = createContext();

export const Web3Provider = ({ children }) => {
  const [web3State, setWeb3State] = useState({
    account: null,
    web3: null,
    contract: null,
    governmentRegulator: null,
    loading: true,
    walletError: null,
    userError: null,
    contractError: null,
    isInitialized: false,
  });

  const updateWalletAddress = async (email) => {
    if (!web3State.account) {
      throw new Error("Không có ví MetaMask nào được kết nối!");
    }

    const response = await fetch("http://localhost:3000/update-wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, walletAddress: web3State.account }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Không thể cập nhật ví MetaMask!");
    }
    console.log("Cập nhật ví thành công:", await response.json());
  };

  const addHardhatNetwork = async () => {
    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0x539", // 1337 in hex
            chainName: "Hardhat Local",
            nativeCurrency: {
              name: "ETH",
              symbol: "ETH",
              decimals: 18,
            },
            rpcUrls: ["http://127.0.0.1:8545/"],
            blockExplorerUrls: null,
          },
        ],
      });
      console.log("Đã thêm mạng Hardhat vào MetaMask");
    } catch (error) {
      console.error("Lỗi khi thêm mạng Hardhat:", error);
      if (error.code === 4001) {
        throw new Error("Bạn đã từ chối thêm mạng Hardhat.");
      } else if (error.code === -32601) {
        throw new Error("MetaMask không hỗ trợ phương thức này.");
      } else {
        throw new Error("Không thể thêm mạng Hardhat: " + extractErrorMessage(error));
      }
    }
  };

  const switchToHardhatNetwork = async () => {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x539" }],
      });
      console.log("Đã chuyển sang mạng Hardhat");
    } catch (switchError) {
      console.error("Lỗi khi chuyển mạng:", switchError);
      if (switchError.code === 4902) {
        await addHardhatNetwork();
        await switchToHardhatNetwork(); // Thử lại
      } else {
        throw new Error("Không thể chuyển sang mạng Hardhat: " + extractErrorMessage(switchError));
      }
    }
  };

  const extractErrorMessage = (error) => {
    if (!error) return "Lỗi không xác định";

    if (error.code === -32603) {
      if (error.message.includes("invalid block tag")) {
        return "Block tag không hợp lệ. Kiểm tra Hardhat node và đảm bảo blockchain đang chạy.";
      }
      return "Lỗi JSON-RPC nội bộ. Vui lòng kiểm tra kết nối Hardhat node và reset mạng trong MetaMask.";
    }
    if (error.code === 4001) {
      return "Bạn đã từ chối kết nối ví MetaMask.";
    }
    if (error.message.includes("permissions request already pending")) {
      return "Yêu cầu quyền truy cập đang chờ xử lý. Vui lòng mở MetaMask và xác nhận.";
    }
    if (error.message.includes("Internal JSON-RPC error")) {
      return "Lỗi JSON-RPC nội bộ từ MetaMask. Hãy thử reset tài khoản MetaMask (Cài đặt > Nâng cao > Reset tài khoản) và thêm lại mạng Hardhat.";
    }

    return error.message || "Lỗi kết nối ví MetaMask không xác định.";
  };

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        throw new Error("MetaMask không được cài đặt! Vui lòng cài đặt MetaMask.");
      }

      const web3 = new Web3(window.ethereum);
      console.log("Đã khởi tạo Provider");

      // Kiểm tra và chuyển mạng trước khi yêu cầu accounts
      const currentChainId = await web3.eth.getChainId();
      console.log("Chain ID hiện tại:", currentChainId);

      if (Number(currentChainId) !== 1337) {
        await switchToHardhatNetwork();
      }

      // Kiểm tra block mới nhất
      const latestBlock = await web3.eth.getBlockNumber();
      console.log("Block mới nhất:", latestBlock);

      // Kiểm tra nếu đã có accounts (đã kết nối)
      let accounts = await window.ethereum.request({ method: "eth_accounts" });
      if (accounts.length === 0) {
        // Yêu cầu kết nối nếu chưa
        accounts = await window.ethereum.request({
          method: "eth_requestAccounts",
        });
      }
      const account = accounts[0];

      const contractAddresses = await fetch(
        "http://localhost:3000/contract-address"
      ).then((res) => res.json());
      console.log(
        "Địa chỉ FruitSupplyChain từ API:",
        contractAddresses.FruitSupplyChain
      );
      console.log(
        "Địa chỉ GovernmentRegulator từ API:",
        contractAddresses.GovernmentRegulator
      );

      const contractBytecode = await web3.eth.getCode(
        contractAddresses.FruitSupplyChain,
        "latest"
      );
      console.log(
        "Bytecode tại địa chỉ FruitSupplyChain:",
        contractBytecode.substring(0, 100) + "..."
      );
      if (contractBytecode === "0x") {
        throw new Error("Không tìm thấy bytecode tại địa chỉ FruitSupplyChain. Vui lòng redeploy hợp đồng.");
      }

      const governmentRegulatorBytecode = await web3.eth.getCode(
        contractAddresses.GovernmentRegulator,
        "latest"
      );
      console.log(
        "Bytecode tại địa chỉ GovernmentRegulator:",
        governmentRegulatorBytecode.substring(0, 100) + "..."
      );
      if (governmentRegulatorBytecode === "0x") {
        throw new Error("Không tìm thấy bytecode tại địa chỉ GovernmentRegulator. Vui lòng redeploy hợp đồng.");
      }

      const contract = new web3.eth.Contract(
        contractData.abi,
        contractAddresses.FruitSupplyChain,
        { handleRevert: true }
      );
      console.log("Hợp đồng FruitSupplyChain:", contract);

      const governmentRegulator = new web3.eth.Contract(
        governmentRegulatorData.abi,
        contractAddresses.GovernmentRegulator,
        { handleRevert: true }
      );
      console.log("Hợp đồng GovernmentRegulator:", governmentRegulator);

      console.log("Tài khoản:", account);
      setWeb3State((prev) => ({
        ...prev,
        account,
        web3,
        contract,
        governmentRegulator,
        loading: false,
        walletError: null,
        userError: null,
        contractError: null,
        isInitialized: true,
      }));
      console.log("Đã đặt isInitialized = true, web3Loading = false");

      return account;
    } catch (error) {
      console.error("Lỗi chi tiết khi kết nối ví MetaMask:", error);
      console.error("Full error object:", JSON.stringify(error, null, 2));

      let errorMessage = extractErrorMessage(error);
      setWeb3State((prev) => ({
        ...prev,
        walletError: errorMessage,
        loading: false,
        isInitialized: false,
      }));
      throw new Error(errorMessage);
    }
  };

  const resetAccount = () => {
    setWeb3State((prev) => ({
      ...prev,
      account: null,
      contract: null,
      governmentRegulator: null,
      loading: false,
      isInitialized: false,
    }));
    console.log("Reset account state");
  };

  const executeTransaction = async ({
    type,
    productId,
    fruitId,
    price,
    quantity,
    inventoryId,
  }) => {
    if (!web3State.web3 || !web3State.contract || !web3State.account) {
      throw new Error("Web3 hoặc hợp đồng chưa được khởi tạo!");
    }

    try {
      if (type === "listProductForSale") {
        if (!productId || !fruitId || !price || !quantity || !inventoryId) {
          throw new Error("Thiếu thông tin cần thiết để đăng bán sản phẩm!");
        }

        const priceInWei = web3State.web3.utils.toWei(
          price.toString(),
          "ether"
        );

        const gasEstimate = await web3State.contract.methods
          .listProductForSale(fruitId, priceInWei, quantity, true)
          .estimateGas({ from: web3State.account });

        const result = await web3State.contract.methods
          .listProductForSale(fruitId, priceInWei, quantity, true)
          .send({
            from: web3State.account,
            gas: (BigInt(gasEstimate) + BigInt(gasEstimate / 5n)).toString(),
          });

        const listingId = result.events.ProductListed.returnValues.listingId;

        console.log("Giao dịch listProductForSale thành công:", result);
        return {
          transactionHash: result.transactionHash,
          listingId: listingId,
          fruitId: fruitId,
        };
      } else {
        throw new Error("Loại giao dịch không được hỗ trợ: " + type);
      }
    } catch (error) {
      console.error("Lỗi khi thực hiện giao dịch:", error);
      let errorMessage = extractErrorMessage(error);
      throw new Error(errorMessage);
    }
  };

  const addManager = async (managerAddress) => {
    if (!web3State.web3 || !web3State.contract || !web3State.account) {
      throw new Error("Web3 hoặc hợp đồng chưa được khởi tạo!");
    }
    try {
      if (!web3State.web3.utils.isAddress(managerAddress)) {
        throw new Error("Địa chỉ ví không hợp lệ!");
      }

      const gasEstimate = await web3State.contract.methods
        .addManager(managerAddress)
        .estimateGas({ from: web3State.account });

      const result = await web3State.contract.methods
        .addManager(managerAddress)
        .send({
          from: web3State.account,
          gas: (BigInt(gasEstimate) + BigInt(gasEstimate / 5n)).toString(),
        });

      console.log("Giao dịch addManager thành công:", result);
      return { transactionHash: result.transactionHash };
    } catch (error) {
      console.error("Lỗi khi thêm manager:", error);
      let errorMessage = extractErrorMessage(error);
      throw new Error(errorMessage);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      if (!window.ethereum) {
        if (isMounted) {
          setWeb3State((prev) => ({
            ...prev,
            walletError: "MetaMask không được cài đặt!",
            loading: false,
            isInitialized: false,
          }));
        }
        return;
      }

      try {
        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        });
        if (accounts.length > 0 && isMounted) {
          await connectWallet();
        } else if (isMounted) {
          setWeb3State((prev) => ({
            ...prev,
            loading: false,
            isInitialized: false,
          }));
        }
      } catch (error) {
        console.error("Lỗi khi khởi tạo Web3:", error);
        if (isMounted) {
          setWeb3State((prev) => ({
            ...prev,
            walletError: extractErrorMessage(error),
            loading: false,
            isInitialized: false,
          }));
        }
      }

      const handleAccountsChanged = async (accounts) => {
        console.log("Accounts changed:", accounts);
        if (!isMounted) return;

        if (accounts.length === 0) {
          console.log("No accounts available, resetting...");
          resetAccount();
        } else if (accounts[0] !== web3State.account) {
          try {
            await connectWallet();
          } catch (error) {
            console.error("Lỗi khi xử lý accountsChanged:", error);
            resetAccount();
          }
        }
      };

      const handleChainChanged = async () => {
        console.log("Chain changed, resetting state and reconnecting...");
        if (!isMounted) return;

        resetAccount();
        try {
          await connectWallet();
        } catch (error) {
          console.error("Lỗi khi xử lý chainChanged:", error);
          resetAccount();
        }
      };

      if (window.ethereum) {
        window.ethereum.on("accountsChanged", handleAccountsChanged);
        window.ethereum.on("chainChanged", handleChainChanged);
      }

      return () => {
        isMounted = false;
        if (window.ethereum) {
          window.ethereum.removeListener(
            "accountsChanged",
            handleAccountsChanged
          );
          window.ethereum.removeListener("chainChanged", handleChainChanged);
        }
      };
    };

    init();
  }, []);

  return (
    <Web3Context.Provider
      value={{
        ...web3State,
        fruitSupplyChain: web3State.contract,
        governmentRegulatorContract: web3State.governmentRegulator,
        connectWallet,
        updateWalletAddress,
        resetAccount,
        executeTransaction,
        addManager,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};

export const useWeb3 = () => useContext(Web3Context);