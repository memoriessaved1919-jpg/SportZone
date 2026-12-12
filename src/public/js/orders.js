console.log("Orders frontend javascript file");

$(function () {
  // Status o'zgarganda backendga yangilash so'rovi
  $(".order-status").on("change", async function (e) {
    const orderId = e.target.id;
    const select = $(e.target);
    const currentStatus = select.data("current");
    const orderStatus = select.val();

    const message =
      orderStatus === "DELETE" && currentStatus === "PROCESS"
        ? "This order is paid. Cancel it and return the items to stock?"
        : `Change order status to ${orderStatus}?`;

    if (!confirm(message)) {
      select.val(currentStatus); // bekor qilinsa eski holatga qaytaramiz
      return;
    }

    try {
      const response = await axios.post("/admin/order/edit", {
        orderId: orderId,
        orderStatus: orderStatus,
      });
      if (response.data.data) window.location.reload();
      else throw new Error("Order update failed!");
    } catch (err) {
      console.log(err);
      const msg = err.response?.data?.message ?? "Order update failed!";
      alert(msg);
      select.val(currentStatus);
    }
  });
});
