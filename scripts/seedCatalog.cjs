// scripts/seedCatalog.cjs
const fs = require("fs");
const path = require("path");

async function main() {
  const addressesPath = path.resolve(__dirname, "../contract-addresses.json");
  if (!fs.existsSync(addressesPath)) {
    throw new Error(
      `Không tìm thấy contract-addresses.json tại ${addressesPath}`
    );
  }
  const { FruitSupplyChain } = JSON.parse(
    fs.readFileSync(addressesPath, "utf8")
  );

  const [owner] = await ethers.getSigners();
  console.log("Dùng owner:", owner.address);
  console.log("FruitSupplyChain:", FruitSupplyChain);

  // ✅ Kiểm tra có code tại địa chỉ hay không
  const code = await ethers.provider.getCode(FruitSupplyChain);
  if (code === "0x") {
    throw new Error(
      `Không có bytecode tại ${FruitSupplyChain}. File địa chỉ đã cũ hoặc bạn đang ở sai network. 
Hãy redeploy và cập nhật lại contract-addresses.json.`
    );
  }

  const contract = await ethers.getContractAt(
    "FruitSupplyChain",
    FruitSupplyChain,
    owner
  );

  const items = [
    {
      type: "Rau",
      desc: "Rau tươi",
      season: "Quanh năm",
      nutrition: "Vitamin, chất xơ",
      storage: "Bảo quản mát 5–10°C",
      varieties: ["Rau muống", "Rau cải"],
    },
    {
      type: "Củ",
      desc: "Nhóm củ",
      season: "Quanh năm",
      nutrition: "Tinh bột, chất xơ",
      storage: "Khô ráo, thoáng mát",
      varieties: ["Khoai tây", "Cà rốt"],
    },
    {
      type: "Quả",
      desc: "Nhóm quả",
      season: "Theo mùa",
      nutrition: "Vitamin, khoáng chất",
      storage: "Mát 5–12°C",
      varieties: ["Táo", "Cam"],
    },
    {
      type: "Nấm",
      desc: "Nấm tươi",
      season: "Quanh năm",
      nutrition: "Đạm thực vật",
      storage: "Mát 2–6°C",
      varieties: ["Nấm rơm", "Nấm mỡ"],
    },
    {
      type: "Hạt",
      desc: "Hạt khô",
      season: "Quanh năm",
      nutrition: "Chất béo tốt, đạm",
      storage: "Khô ráo, kín",
      varieties: ["Hạt điều", "Hạnh nhân"],
    },
    {
      type: "Khác",
      desc: "Khác",
      season: "Tùy loại",
      nutrition: "Tùy loại",
      storage: "Tùy loại",
      varieties: ["Mặc định 1", "Mặc định 2"],
    },
  ];

  for (const it of items) {
    // đọc thử; nếu decode lỗi, in thêm code length để debug
    try {
      const cat = await contract.getFruitCatalog(it.type);
      const exists = (cat?.[0] ?? "").length > 0;
      if (exists) {
        console.log(`Đã có catalog: ${it.type} -> bỏ qua`);
        continue;
      }
    } catch (e) {
      const codeNow = await ethers.provider.getCode(FruitSupplyChain);
      console.error(
        "getFruitCatalog decode error. code length =",
        codeNow.length,
        e
      );
      throw e;
    }

    console.log(`Thêm catalog: ${it.type}`);
    const tx = await contract.addFruitCatalog(
      it.type,
      it.desc,
      it.season,
      it.nutrition,
      it.storage,
      it.varieties
    );
    await tx.wait();
    console.log(`✔ Added ${it.type} | tx: ${tx.hash}`);
  }

  const all = await contract.getAllFruitTypes();
  console.log("Hiện có:", all);
  console.log("Hoàn tất seed catalog.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
