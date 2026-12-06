console.log("Products frontend javascript file");

// Har bir mahsulot turi uchun mos o'lchamlar
const SIZES_BY_TYPE = {
  SHOES: [
    "225",
    "230",
    "235",
    "240",
    "245",
    "250",
    "260",
    "265",
    "275",
    "280",
    "290",
  ],
  CLOTHING: ["XS", "S", "M", "L", "XL"],
  BALL: ["FREE"],
  EQUIPMENT: ["FREE"],
};

// Tanlangan turga qarab Size select'ini qayta to'ldirish
function renderSizeOptions() {
  const productType = $(".product-type").val();
  const sizes = SIZES_BY_TYPE[productType];

  const options = sizes.map((size) => {
    const label = size === "FREE" ? "Free size" : size;
    return `<option value="${size}">${label}</option>`;
  });

  $(".product-size").html(options.join(""));
}

$(function () {
  // Sahifa ochilganda va Type o'zgarganda o'lchamlarni yangilash
  renderSizeOptions();
  $(".product-type").on("change", renderSizeOptions);
  // "New Product" bosilganda formani ochish
  $("#process-btn").on("click", () => {
    $(".dish-container").slideToggle(500);
    $("#process-btn").css("display", "none");
  });

  // "Cancel" bosilganda formani yopish
  $("#cancel-btn").on("click", () => {
    $(".dish-container").slideToggle(100);
    $("#process-btn").css("display", "flex");
  });

  // Status o'zgarganda backendga yangilash so'rovi
  $(".new-product-status").on("change", async function (e) {
    const id = e.target.id;
    const productStatus = $(`#${id}.new-product-status`).val();

    try {
      const response = await axios.post(`/admin/product/${id}`, {
        productStatus: productStatus,
      });
      const result = response.data;
      if (result.data) $(".new-product-status").blur();
      else alert("Product update failed!");
    } catch (err) {
      console.log(err);
      alert("Product update failed!");
    }
  });
});

function validateForm() {
  const productName = $(".product-name").val(),
    productPrice = $(".product-price").val(),
    productLeftCount = $(".product-left-count").val(),
    productCollection = $(".product-collection").val(),
    productType = $(".product-type").val(),
    productDesc = $(".product-desc").val();

  if (
    productName === "" ||
    productPrice === "" ||
    productLeftCount === "" ||
    productCollection === "" ||
    productType === "" ||
    productDesc === ""
  ) {
    alert("Please insert all details!");
    return false;
  }
  return true;
}

// Tanlangan rasmni yuklashdan oldin ko'rsatish (preview)
function previewFileHandler(input, order) {
  const file = input.files[0];
  if (!file) return;

  const validImageTypes = ["image/jpg", "image/jpeg", "image/png"];
  if (!validImageTypes.includes(file.type)) {
    alert("Please insert only jpeg, jpg and png!");
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = function () {
    $(`#image-section-${order}`).attr("src", reader.result);
  };
  reader.readAsDataURL(file);
}
