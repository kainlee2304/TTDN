// src/components/FarmManagement/AddFarmProductForm.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useWeb3 } from "../../contexts/Web3Context";
import { addFruitProduct } from "../../services/fruitService";
import axios from "axios";
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Grid,
  Paper,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { useForm } from "react-hook-form";
import "../FruitCatalog/CatalogStyles.css";
import MetaMaskSDK from "@metamask/sdk";

// ====== Config ======
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:3000";
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";
const GEMINI_API_KEY = "AIzaSyDolGayJfWFtlPVn5Rn_ZgVC2WVf4TKCM8";

// Nhóm thực phẩm
const FOOD_CATEGORIES = ["Rau", "Củ", "Quả", "Nấm", "Hạt", "Khác"];

// ====== MetaMask SDK ======
const MMSDK = new MetaMaskSDK({
  dappMetadata: {
    name: "Chuỗi Cung Ứng Thực Phẩm",
    url: window.location.origin,
  },
});

// ====== Web3 helpers ======
const useWeb3Actions = () => {
  const {
    account,
    contract,
    web3,
    connectWallet,
    updateWalletAddress,
    loading: web3Loading,
    walletError,
    userError,
    contractError,
    setWalletError,
  } = useWeb3();

  const handleConnect = async () => {
    try {
      const ethereum = MMSDK.getProvider();
      await ethereum.request({ method: "eth_requestAccounts" });
      await connectWallet();
    } catch (err) {
      console.error("Lỗi khi kết nối ví MetaMask:", err);
      throw new Error("Không thể kết nối ví MetaMask: " + err.message);
    }
  };

  return {
    account,
    contract,
    web3,
    handleConnect,
    updateWalletAddress,
    web3Loading,
    walletError,
    userError,
    contractError,
    setWalletError,
  };
};

// ====== Product form (UI) ======
const ProductForm = ({
  register,
  errors,
  handleImageChange,
  farms,
  product,
  imagePreview,
  fileInputRef,
}) => {
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Nhập tên sản phẩm"
          {...register("name", { required: "Tên sản phẩm là bắt buộc" })}
          error={!!errors.name}
          helperText={errors.name?.message}
          variant="standard"
          InputLabelProps={{ shrink: true }}
        />
      </Grid>

      <Grid item xs={12}>
        <FormControl fullWidth variant="standard">
          <InputLabel shrink>Nhóm thực phẩm</InputLabel>
          <Select
            {...register("category", {
              required: "Nhóm thực phẩm là bắt buộc",
            })}
            error={!!errors.category}
            defaultValue=""
          >
            <MenuItem value="" disabled>
              Chọn nhóm
            </MenuItem>
            {FOOD_CATEGORIES.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </Select>
          {errors.category && (
            <Typography color="error">{errors.category.message}</Typography>
          )}
        </FormControl>
      </Grid>

      <Grid item xs={12}>
        <FormControl fullWidth variant="standard">
          <InputLabel shrink>Chất lượng</InputLabel>
          <Select
            {...register("quality", { required: "Chất lượng là bắt buộc" })}
            error={!!errors.quality}
            defaultValue="A"
          >
            <MenuItem value="A">A</MenuItem>
            <MenuItem value="B">B</MenuItem>
            <MenuItem value="C">C</MenuItem>
            <MenuItem value="standard">Tiêu chuẩn</MenuItem>
          </Select>
          {errors.quality && (
            <Typography color="error">{errors.quality.message}</Typography>
          )}
        </FormControl>
      </Grid>

      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Nhập giá sản phẩm (AGT token)"
          type="number"
          {...register("price", {
            required: "Giá là bắt buộc",
            min: { value: 0, message: "Giá phải lớn hơn 0" },
          })}
          error={!!errors.price}
          helperText={errors.price?.message}
          variant="standard"
          InputLabelProps={{ shrink: true }}
        />
      </Grid>

      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Nhập số lượng (đơn vị/hộp)"
          type="number"
          {...register("quantity", {
            required: "Số lượng là bắt buộc",
            min: { value: 1, message: "Số lượng phải lớn hơn 0" },
          })}
          error={!!errors.quantity}
          helperText={errors.quantity?.message}
          variant="standard"
          InputLabelProps={{ shrink: true }}
        />
      </Grid>

      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Nhập thông tin mô tả sản phẩm tại đây..."
          {...register("description", { required: "Mô tả là bắt buộc" })}
          error={!!errors.description}
          helperText={errors.description?.message}
          variant="standard"
          InputLabelProps={{ shrink: true }}
          multiline
          rows={2}
        />
      </Grid>

      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Hình ảnh"
          type="file"
          onChange={handleImageChange}
          InputLabelProps={{ shrink: true }}
          variant="standard"
          inputRef={fileInputRef}
        />
        {imagePreview && (
          <Box sx={{ mt: 2 }}>
            <img
              src={imagePreview}
              alt="Xem trước sản phẩm"
              style={{ maxWidth: "200px", borderRadius: "5px" }}
            />
          </Box>
        )}
      </Grid>

      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Ngày sản xuất"
          type="date"
          {...register("productiondate", {
            required: "Ngày sản xuất là bắt buộc",
          })}
          error={!!errors.productiondate}
          helperText={errors.productiondate?.message}
          InputLabelProps={{ shrink: true }}
          variant="standard"
        />
      </Grid>

      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Ngày hết hạn"
          type="date"
          {...register("expirydate", {
            required: "Ngày hết hạn là bắt buộc",
            validate: (value, { productiondate }) =>
              new Date(value) > new Date(productiondate) ||
              "Ngày hết hạn phải sau ngày sản xuất",
          })}
          error={!!errors.expirydate}
          helperText={errors.expirydate?.message}
          InputLabelProps={{ shrink: true }}
          variant="standard"
        />
      </Grid>

      <Grid item xs={12}>
        <FormControl fullWidth variant="standard">
          <InputLabel shrink>Farm</InputLabel>
          <Select
            {...register("farm_id", { required: "Farm là bắt buộc" })}
            error={!!errors.farm_id}
            defaultValue=""
          >
            <MenuItem value="" disabled>
              Chọn farm
            </MenuItem>
            {farms.map((farm) => (
              <MenuItem key={farm.id} value={farm.id}>
                {farm.farm_name}
              </MenuItem>
            ))}
          </Select>
          {errors.farm_id && (
            <Typography color="error">{errors.farm_id.message}</Typography>
          )}
        </FormControl>
      </Grid>
    </Grid>
  );
};

// ====== Main component ======
const AddFarmProductForm = () => {
  const navigate = useNavigate();
  const {
    account,
    contract,
    web3,
    handleConnect,
    updateWalletAddress,
    web3Loading,
    walletError,
    userError,
    contractError,
    setWalletError,
  } = useWeb3Actions();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [openImageResult, setOpenImageResult] = useState(false);
  const [imageResultMessage, setImageResultMessage] = useState("");
  const [imageResultIsError, setImageResultIsError] = useState(false);
  const [imageCheckLoading, setImageCheckLoading] = useState(false);
  const [fruitId, setFruitId] = useState(null);
  const user = JSON.parse(localStorage.getItem("user")) || {};
  const fileInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: "",
      category: "",
      quality: "A",
      price: "",
      quantity: "",
      description: "",
      productiondate: new Date().toISOString().split("T")[0],
      expirydate: new Date(new Date().setMonth(new Date().getMonth() + 1))
        .toISOString()
        .split("T")[0],
      farm_id: "",
    },
  });

  const product = watch();

  // ====== Fetch farms ======
  useEffect(() => {
    if (!user.email) {
      navigate("/dang-nhap");
      return;
    }
    if (!account) return;

    const fetchFarms = async () => {
      try {
        setFarmsLoading(true);
        const response = await fetch(
          `${BACKEND_URL}/farms/user?email=${encodeURIComponent(user.email)}`,
          {
            headers: {
              "Content-Type": "application/json",
              "x-ethereum-address": account,
            },
          }
        );
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || "Không thể lấy danh sách farm");
        }
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          setFarms(data);
        } else {
          setError("Không tìm thấy farm của bạn! Vui lòng tạo farm trước.");
          setTimeout(() => navigate("/farms/register"), 3000);
        }
      } catch (err) {
        setError("Không thể lấy danh sách farm: " + err.message);
      } finally {
        setFarmsLoading(false);
      }
    };

    fetchFarms();
  }, [user.email, account, navigate]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => navigate("/farms/products"), 3000);
      return () => clearTimeout(timer);
    }
  }, [success, navigate]);

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
    });

  const checkImageQuality = async (file) => {
    setImageCheckLoading(true);
    try {
      const base64 = await fileToBase64(file);
      const prompt =
        "Xem hình ảnh này của một sản phẩm nông nghiệp. Hình ảnh có cho thấy dấu hiệu hư hỏng, thối rữa hoặc bị hỏng không? Trả lời 'CÓ' nếu có, 'KHÔNG' nếu không, sau đó giải thích ngắn gọn bằng tiếng Việt.";
      const requestBody = {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: file.type,
                  data: base64,
                },
              },
            ],
          },
        ],
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        }
      );

      if (!response.ok) {
        throw new Error("Lỗi khi gọi API Gemini");
      }

      const data = await response.json();
      const text = data.candidates[0].content.parts[0].text.trim();
      const isDamaged = text.toUpperCase().startsWith("CÓ");
      const reason = text.substring(text.indexOf(" ") + 1).trim() || text;

      return { isDamaged, reason };
    } finally {
      setImageCheckLoading(false);
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImageResultMessage("Hình ảnh quá lớn! Vui lòng chọn hình ảnh dưới 5MB.");
      setImageResultIsError(true);
      setOpenImageResult(true);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);

    try {
      const { isDamaged, reason } = await checkImageQuality(file);
      if (isDamaged) {
        setImageResultMessage(`Hình ảnh cho thấy sản phẩm hỏng hoặc hư: ${reason}`);
        setImageResultIsError(true);
        setOpenImageResult(true);
        setImageFile(null);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        URL.revokeObjectURL(previewUrl);
      } else {
        setImageResultMessage(`Hình ảnh hợp lệ: ${reason}`);
        setImageResultIsError(false);
        setOpenImageResult(true);
        setImageFile(file);
      }
    } catch (err) {
      setImageResultMessage("Lỗi khi kiểm tra hình ảnh bằng AI: " + err.message);
      setImageResultIsError(true);
      setOpenImageResult(true);
      setImageFile(null);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleImageResultClose = () => {
    setOpenImageResult(false);
    setImageResultMessage("");
    setImageResultIsError(false);
  };

  const handleUpdateWallet = async () => {
    try {
      await updateWalletAddress(user.email);
      setWalletError(null);
      setError(null);
      // Refresh farms
      const response = await fetch(
        `${BACKEND_URL}/farms/user?email=${encodeURIComponent(user.email)}`,
        {
          headers: {
            "Content-Type": "application/json",
            "x-ethereum-address": account || "",
          },
        }
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Không thể lấy danh sách farm");
      }
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setFarms(data);
      } else {
        setError("Không tìm thấy farm của bạn! Vui lòng tạo farm trước.");
        setTimeout(() => navigate("/farms/register"), 3000);
      }
    } catch (err) {
      setError("Không thể cập nhật ví: " + err.message);
    }
  };

  const generateProductCode = (name) => {
    const nameWithoutDiacritics = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
    const namePrefix = nameWithoutDiacritics
      .toUpperCase()
      .replace(/\s/g, "")
      .slice(0, 8);
    const randomNum = Math.floor(100 + Math.random() * 900);
    return `${namePrefix}${randomNum}`;
  };

  const uploadToIPFS = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await fetch(`${BACKEND_URL}/ipfs/add`, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || errorData.details || "Lỗi khi upload lên IPFS"
        );
      }
      const data = await response.json();
      if (!data.hash) {
        throw new Error("Không nhận được hash từ IPFS");
      }
      const checkResponse = await fetch(`${IPFS_GATEWAY}${data.hash}`, {
        method: "HEAD",
      });
      if (!checkResponse.ok) {
        throw new Error("Hash IPFS không hợp lệ hoặc không tồn tại.");
      }
      return data.hash;
    } catch (error) {
      throw new Error("Không thể upload ảnh lên IPFS: " + error.message);
    }
  };

  // Thêm vào catalog (tên hàm vẫn là fruit để không phải redeploy)
  const addFruitCatalog = async (fruitType) => {
    try {
      let gasEstimate;
      try {
        gasEstimate = await contract.methods
          .addFruitCatalog(
            fruitType,
            `Mô tả về ${fruitType}`,
            "Theo mùa",
            "Giàu dinh dưỡng",
            "Bảo quản phù hợp loại hàng",
            [`${fruitType} Nhóm 1`, `${fruitType} Nhóm 2`]
          )
          .estimateGas({ from: account });
      } catch (e) {
        console.error("estimateGas addFruitCatalog failed:", e);
        let reason = extractRevertReason(e);
        throw new Error(`Ước tính gas cho addFruitCatalog thất bại: ${reason}`);
      }

      const tx = await contract.methods
        .addFruitCatalog(
          fruitType,
          `Mô tả về ${fruitType}`,
          "Theo mùa",
          "Giàu dinh dưỡng",
          "Bảo quản phù hợp loại hàng",
          [`${fruitType} Nhóm 1`, `${fruitType} Nhóm 2`]
        )
        .send({
          from: account,
          gas: Math.floor(Number(gasEstimate) * 1.5),
        });

      console.log("addFruitCatalog tx:", tx?.transactionHash);
      return tx;
    } catch (error) {
      console.error("Lỗi khi thêm loại vào catalog:", error);
      let reason = extractRevertReason(error);
      throw new Error(`Không thể thêm vào catalog: ${reason}`);
    }
  };

  // Hàm trích xuất lý do revert từ error
  const extractRevertReason = (error) => {
    if (!error) return "Lỗi không xác định";
    
    // In ra toàn bộ error để debug
    console.error("Full error object:", JSON.stringify(error, null, 2));
    
    if (error.message && error.message.includes("revert")) {
      // Ví dụ: "Returned error: execution reverted: Your reason"
      const parts = error.message.split("reverted:");
      return parts[1] ? parts[1].trim() : "Không có lý do cụ thể";
    }
    
    if (error.reason) {
      return error.reason;
    }
    
    if (error.data && error.data.message) {
      return error.data.message;
    }
    
    if (error.data) {
      return JSON.stringify(error.data);
    }
    
    return error.message || "Lỗi nội bộ JSON-RPC";
  };

  // Harvest (ghi bước lên chain) — đã fix theo require trong contract
  const harvestFruit = async (fruitType, origin, farmId, quality, quantity) => {
    try {
      console.log("[harvestFruit] params:", {
        fruitType,
        origin,
        farmId,
        quality,
        quantity,
      });

      // 1) Kiểm tra farm đã đăng ký (đúng với require trong contract)
      let farmExists = false;
      try {
        farmExists = await contract.methods.isFarmRegistered(farmId).call();
        console.log("[isFarmRegistered]", farmId, "=>", farmExists);
      } catch (error) {
        console.warn("isFarmRegistered lỗi:", error);
        let reason = extractRevertReason(error);
        throw new Error(`Không kiểm tra được farm trên blockchain: ${reason}`);
      }
      if (!farmExists) {
        throw new Error("Farm chưa được đăng ký trên blockchain!");
      }

      // 2) Đảm bảo loại đã có trong catalog (fruitCatalogs[_fruitType].name != "")
      let catalogExists = false;
      try {
        const catalog = await contract.methods
          .getFruitCatalog(fruitType)
          .call();
        catalogExists = (catalog?.[0] ?? "").length > 0;
        console.log("[getFruitCatalog] exists?", catalogExists);
      } catch (error) {
        console.warn("getFruitCatalog lỗi:", error);
        let reason = extractRevertReason(error);
        console.warn(`getFruitCatalog thất bại: ${reason}`);
      }

      if (!catalogExists) {
        // Chỉ Owner/Manager mới được gọi addFruitCatalog (onlyAuthorized)
        const owner = await contract.methods.owner().call();
        const isManager = await contract.methods
          .authorizedManagers(account)
          .call();
        if (owner.toLowerCase() === account.toLowerCase() || isManager) {
          await addFruitCatalog(fruitType);
        } else {
          throw new Error(
            `Loại "${fruitType}" chưa có trong catalog. Vui lòng nhờ Owner/Manager thêm trước.`
          );
        }
      }

      // 3) Ước tính gas — nếu fail ở đây thường là do require sẽ revert
      let gasEstimate;
      try {
        gasEstimate = await contract.methods
          .harvestFruit(fruitType, origin, farmId, quality, quantity)
          .estimateGas({ from: account });
      } catch (e) {
        console.error("estimateGas harvestFruit failed:", e);
        let reason = extractRevertReason(e);
        throw new Error(
          `Giao dịch sẽ bị từ chối: ${reason}. Kiểm tra lại farm đăng ký, loại catalog, quantity > 0.`
        );
      }

      // 4) Gửi tx
      let tx;
      try {
        tx = await contract.methods
          .harvestFruit(fruitType, origin, farmId, quality, quantity)
          .send({
            from: account,
            gas: Math.floor(Number(gasEstimate) * 1.5),
          });
      } catch (e) {
        console.error("send harvestFruit failed:", e);
        let reason = extractRevertReason(e);
        throw new Error(`Gửi giao dịch thất bại: ${reason}`);
      }

      console.log("harvestFruit tx:", tx?.transactionHash, tx?.events);

      // Đọc fruitId từ event
      const emittedFruitId =
        tx?.events?.StepRecorded?.returnValues?.fruitId ||
        tx?.events?.FruitHarvested?.returnValues?.fruitId ||
        tx?.events?.Harvested?.returnValues?.fruitId;

      if (!emittedFruitId) {
        console.warn(
          "Không tìm thấy fruitId trong events, events=",
          tx?.events
        );
        throw new Error("Không đọc được fruitId từ sự kiện.");
      }
      return emittedFruitId.toString();
    } catch (error) {
      console.error("Lỗi chi tiết khi gọi harvestFruit:", error);
      throw new Error("Không thể ghi nhận thu hoạch: " + error.message);
    }
  };

  // ====== Submit (bước 1: validate/harvest) ======
  const onSubmit = async (data) => {
    if (!account || !contract) {
      setError("Vui lòng kết nối ví MetaMask và khởi tạo hợp đồng!");
      return;
    }

    try {
      // Kiểm tra vai trò Producer (backend)
      const response = await axios.get(`${BACKEND_URL}/check-role`, {
        headers: { "x-ethereum-address": account },
      });
      const { role } = response.data;
      if (role !== "Producer") {
        throw new Error("Chỉ Producer mới có thể thu hoạch sản phẩm!");
      }

      // Không chặn nếu không phải Owner/Manager (việc add catalog đã xử lý ở harvestFruit)
      const owner = await contract.methods.owner().call();
      const isManager = await contract.methods
        .authorizedManagers(account)
        .call();
      if (owner.toLowerCase() !== account.toLowerCase() && !isManager) {
        console.warn(
          "Tài khoản không phải Owner/Manager. Vẫn tiếp tục quy trình harvest."
        );
      }

      const farm = farms.find((f) => f.id === data.farm_id);
      if (!farm) throw new Error("Không tìm thấy farm đã chọn.");

      // LƯU Ý: Contract dùng _farmId là string đã registerFarm — ở đây dùng farm.farm_name
      const newFruitId = await harvestFruit(
        data.category, // _fruitType
        "Việt Nam", // _origin
        farm.farm_name, // _farmId (string, đúng cái đã registerFarm)
        data.quality || "Tiêu chuẩn", // _quality
        parseInt(data.quantity, 10) // _quantity
      );

      setFruitId(newFruitId);
      setOpenConfirm(true);
    } catch (error) {
      console.error("Lỗi trong onSubmit:", error);
      setError("Không thể thêm sản phẩm: " + (error?.message || String(error)));
    }
  };

  // ====== Confirm (bước 2: upload ảnh (nếu có) + set hash + gọi API backend) ======
  const confirmSubmit = async (data) => {
    setOpenConfirm(false);
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const productCode = generateProductCode(data.name);
      const fruitType = data.category;

      // Upload ảnh nếu có
      let ipfsHash = "";
      if (imageFile) {
        ipfsHash = await uploadToIPFS(imageFile);
      }

      // Chỉ set hash nếu có ảnh
      if (ipfsHash) {
        let gasEstimate;
        try {
          gasEstimate = await contract.methods
            .setFruitHash(fruitType, ipfsHash)
            .estimateGas({ from: account });
        } catch (e) {
          console.error("estimateGas setFruitHash failed:", e);
          let reason = extractRevertReason(e);
          throw new Error(`Ước tính gas cho setFruitHash thất bại: ${reason}`);
        }

        let tx;
        try {
          tx = await contract.methods
            .setFruitHash(fruitType, ipfsHash)
            .send({
              from: account,
              gas: Math.floor(Number(gasEstimate) * 1.5),
            });
        } catch (e) {
          console.error("send setFruitHash failed:", e);
          let reason = extractRevertReason(e);
          throw new Error(`Gửi giao dịch setFruitHash thất bại: ${reason}`);
        }

        console.log("setFruitHash tx:", tx?.transactionHash);
      }

      // Gửi về backend
      const productData = {
        name: data.name,
        productcode: productCode,
        category: data.category, // nhóm thực phẩm
        description: data.description,
        price: data.price,
        quantity: data.quantity,
        productdate: data.productiondate,
        expirydate: data.expirydate,
        farm_id: data.farm_id,
        email: (JSON.parse(localStorage.getItem("user")) || {}).email,
        frontendHash: ipfsHash || "",
        fruitId: fruitId,
        quality: data.quality,
      };

      const addProductResult = await addFruitProduct(productData, {
        "x-ethereum-address": account,
      });
      console.log("Kết quả /products:", addProductResult);

      setSuccess("Thêm sản phẩm thành công!");
    } catch (err) {
      console.error("Lỗi trong confirmSubmit:", err);
      let errorMessage = "Không thể thêm sản phẩm. Vui lòng thử lại sau.";
      let reason = extractRevertReason(err);
      if (err.code === -32603) {
        errorMessage = `Lỗi giao dịch blockchain: ${reason}. Vui lòng kiểm tra Hardhat node.`;
      } else if ((err.message || "").includes("out of gas")) {
        errorMessage = "Giao dịch hết gas.";
      } else if ((err.message || "").includes("revert")) {
        errorMessage = `Hợp đồng từ chối giao dịch: ${reason}`;
      } else if ((err.message || "").includes("Failed to fetch")) {
        errorMessage = "Không thể kết nối đến backend.";
      } else if ((err.message || "").includes("IPFS")) {
        errorMessage = err.message;
      } else {
        errorMessage = reason;
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // ====== Render ======
  return (
    <Box sx={{ p: 3, maxWidth: "600px", margin: "0 auto" }}>
      <Paper
        elevation={0}
        sx={{ p: 4, borderRadius: 2, border: "1px solid #ddd" }}
      >
        <Typography
          variant="h5"
          sx={{ fontWeight: "bold", color: "#000", mb: 3 }}
        >
          Thêm sản phẩm
        </Typography>

        {web3Loading && (
          <Alert severity="info" sx={{ mb: 3 }}>
            Đang khởi tạo Web3, vui lòng chờ...
          </Alert>
        )}
        {farmsLoading && (
          <Alert severity="info" sx={{ mb: 3 }}>
            Đang tải danh sách farm, vui lòng chờ...
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {success}
          </Alert>
        )}
        {walletError && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {walletError}
            {walletError.includes(
              "Địa chỉ ví MetaMask không được liên kết"
            ) && (
              <Button
                variant="contained"
                color="secondary"
                onClick={handleUpdateWallet}
                sx={{
                  ml: 2,
                  textTransform: "none",
                  bgcolor: "#f50057",
                  "&:hover": { bgcolor: "#c51162" },
                }}
              >
                Cập nhật ví MetaMask
              </Button>
            )}
          </Alert>
        )}
        {userError && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {userError}
          </Alert>
        )}
        {contractError && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {contractError}
          </Alert>
        )}

        {!account && !web3Loading && (
          <Box sx={{ mb: 3 }}>
            <Button
              variant="contained"
              color="primary"
              onClick={handleConnect}
              sx={{
                textTransform: "none",
                fontWeight: "bold",
                bgcolor: "#1976D2",
                "&:hover": { bgcolor: "#115293" },
              }}
            >
              Kết nối ví MetaMask
            </Button>
          </Box>
        )}

        {!contract && account && !web3Loading && (
          <Alert severity="error" sx={{ mb: 3 }}>
            Hợp đồng thông minh chưa được khởi tạo. Vui lòng kiểm tra Hardhat
            node và khởi động lại ứng dụng.
          </Alert>
        )}

        {!farmsLoading && farms.length > 0 && (
          <form onSubmit={handleSubmit(onSubmit)}>
            <ProductForm
              register={register}
              errors={errors}
              handleImageChange={handleImageChange}
              farms={farms}
              product={product}
              imagePreview={imagePreview}
              fileInputRef={fileInputRef}
            />
            <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 3 }}>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={
                  loading ||
                  !account ||
                  !contract ||
                  (web3Loading ?? false) ||
                  farmsLoading ||
                  imageCheckLoading
                }
                sx={{
                  textTransform: "none",
                  fontWeight: "bold",
                  bgcolor: "#1976D2",
                  "&:hover": { bgcolor: "#115293" },
                }}
              >
                {loading ? <CircularProgress size={24} /> : "Thêm sản phẩm"}
              </Button>
            </Box>
          </form>
        )}
      </Paper>

      {/* Dialog xác nhận ghi blockchain */}
      <Dialog open={openConfirm} onClose={() => setOpenConfirm(false)}>
        <DialogTitle>Xác nhận thêm sản phẩm</DialogTitle>
        <DialogContent>
          Bạn có chắc muốn thêm sản phẩm này? Giao dịch sẽ được ghi lên blockchain.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenConfirm(false)}>Hủy</Button>
          <Button onClick={() => confirmSubmit(product)}>Xác nhận</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog kết quả kiểm tra hình ảnh */}
      <Dialog open={openImageResult} onClose={handleImageResultClose}>
        <DialogTitle>
          {imageResultIsError ? "Cảnh báo hình ảnh" : "Kết quả kiểm tra hình ảnh"}
        </DialogTitle>
        <DialogContent>
          {imageCheckLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 2 }}>
              <CircularProgress />
              <Typography sx={{ ml: 2 }}>Đang kiểm tra hình ảnh...</Typography>
            </Box>
          ) : (
            <Typography>{imageResultMessage}</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleImageResultClose}>
            {imageResultIsError ? "Đóng" : "OK"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AddFarmProductForm;
