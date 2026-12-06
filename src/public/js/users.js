console.log("Users frontend javascript file");

$(function () {
  // Status o'zgarganda backendga yangilash so'rovi
  $(".member-status").on("change", async function (e) {
    const id = e.target.id;
    const memberStatus = $(`#${id}.member-status`).val();

    try {
      const response = await axios.post("/admin/user/edit", {
        _id: id,
        memberStatus: memberStatus,
      });
      const result = response.data;
      if (result.data) $(".member-status").blur();
      else alert("User update failed!");
    } catch (err) {
      console.log(err);
      alert("User update failed!");
    }
  });
});
