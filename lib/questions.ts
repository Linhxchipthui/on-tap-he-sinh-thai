import type { Question } from "./types";

export const DEFAULT_TOPIC = "Kiến thức về hệ sinh thái";
export const DEFAULT_DURATION_MIN = 30;

export const SAMPLE_QUESTIONS: Question[] = [
  {
    id: "hst-01",
    question: "Hệ sinh thái là gì?",
    options: [
      "Tập hợp các cá thể cùng loài sống trong một khu vực",
      "Quần xã sinh vật và sinh cảnh của nó, tác động qua lại như một thể thống nhất",
      "Tập hợp tất cả các loài thực vật trong một vùng",
      "Môi trường vô sinh bao quanh sinh vật",
    ],
    answer: 1,
    explanation:
      "Hệ sinh thái gồm quần xã sinh vật (thành phần hữu sinh) và sinh cảnh (thành phần vô sinh). Chúng luôn tác động qua lại, trao đổi vật chất và năng lượng, tạo thành một hệ thống tương đối ổn định.",
  },
  {
    id: "hst-02",
    question: "Nhóm nào sau đây thuộc thành phần vô sinh của hệ sinh thái?",
    options: [
      "Vi khuẩn và nấm",
      "Thực vật và tảo",
      "Ánh sáng, nhiệt độ, độ ẩm, chất khoáng",
      "Động vật ăn cỏ",
    ],
    answer: 2,
    explanation:
      "Thành phần vô sinh gồm các yếu tố khí hậu (ánh sáng, nhiệt độ, độ ẩm…), thổ nhưỡng, nước và các chất vô cơ, hữu cơ trong môi trường. Vi khuẩn, nấm, thực vật, động vật đều là thành phần hữu sinh.",
  },
  {
    id: "hst-03",
    question: "Sinh vật sản xuất trong hệ sinh thái là nhóm sinh vật",
    options: [
      "có khả năng tổng hợp chất hữu cơ từ chất vô cơ",
      "phân giải xác sinh vật thành chất vô cơ",
      "sử dụng sinh vật khác làm thức ăn",
      "chỉ sống ký sinh trên cơ thể vật chủ",
    ],
    answer: 0,
    explanation:
      "Sinh vật sản xuất (chủ yếu là thực vật, tảo, vi khuẩn lam) sử dụng năng lượng ánh sáng hoặc hóa học để tổng hợp chất hữu cơ từ chất vô cơ, cung cấp thức ăn cho toàn hệ sinh thái.",
  },
  {
    id: "hst-04",
    question: "Nhóm sinh vật nào đóng vai trò sinh vật phân giải?",
    options: ["Cây xanh và tảo", "Vi khuẩn và nấm hoại sinh", "Động vật ăn thịt", "Động vật ăn cỏ"],
    answer: 1,
    explanation:
      "Sinh vật phân giải (vi khuẩn, nấm hoại sinh, một số động vật đất) phân giải xác chết và chất thải thành chất vô cơ, trả lại cho môi trường để sinh vật sản xuất tái sử dụng.",
  },
  {
    id: "hst-05",
    question:
      "Trong chuỗi thức ăn: Cỏ → Châu chấu → Ếch → Rắn → Đại bàng, sinh vật tiêu thụ bậc 2 là",
    options: ["Châu chấu", "Ếch", "Rắn", "Đại bàng"],
    answer: 1,
    explanation:
      "Cỏ là sinh vật sản xuất (bậc dinh dưỡng cấp 1). Châu chấu ăn cỏ là sinh vật tiêu thụ bậc 1, ếch ăn châu chấu là sinh vật tiêu thụ bậc 2 (bậc dinh dưỡng cấp 3).",
  },
  {
    id: "hst-06",
    question: "Hiệu suất sinh thái giữa hai bậc dinh dưỡng liên tiếp trong tự nhiên thường xấp xỉ",
    options: ["1%", "10%", "50%", "90%"],
    answer: 1,
    explanation:
      "Trung bình chỉ khoảng 10% năng lượng ở bậc dinh dưỡng này được chuyển lên bậc kế tiếp; khoảng 90% bị mất qua hô hấp (tỏa nhiệt), chất thải và các bộ phận rơi rụng.",
  },
  {
    id: "hst-07",
    question: "Đặc điểm của dòng năng lượng trong hệ sinh thái là",
    options: [
      "được tuần hoàn và tái sử dụng liên tục",
      "truyền theo một chiều, phần lớn mất đi dưới dạng nhiệt",
      "tăng dần qua các bậc dinh dưỡng",
      "truyền từ sinh vật tiêu thụ sang sinh vật sản xuất",
    ],
    answer: 1,
    explanation:
      "Năng lượng đi vào hệ sinh thái từ Mặt Trời, truyền một chiều qua các bậc dinh dưỡng và mất dần dưới dạng nhiệt, không quay lại được. Ngược lại, vật chất thì được tuần hoàn.",
  },
  {
    id: "hst-08",
    question: "Loại tháp sinh thái nào luôn có dạng chuẩn (đáy rộng, đỉnh hẹp)?",
    options: ["Tháp số lượng", "Tháp sinh khối", "Tháp năng lượng", "Cả ba loại tháp"],
    answer: 2,
    explanation:
      "Vì năng lượng luôn giảm dần qua các bậc dinh dưỡng nên tháp năng lượng luôn có dạng chuẩn. Tháp số lượng và tháp sinh khối có thể bị đảo ngược (ví dụ: một cây lớn nuôi nhiều sâu; sinh khối thực vật phù du nhỏ hơn động vật phù du tại một thời điểm).",
  },
  {
    id: "hst-09",
    question: "Lưới thức ăn là",
    options: [
      "một chuỗi thức ăn rất dài",
      "tập hợp các chuỗi thức ăn có nhiều mắt xích chung",
      "tập hợp các loài cùng bậc dinh dưỡng",
      "các sinh vật sản xuất trong một quần xã",
    ],
    answer: 1,
    explanation:
      "Trong quần xã, một loài có thể tham gia nhiều chuỗi thức ăn. Các chuỗi thức ăn có mắt xích chung liên kết với nhau tạo thành lưới thức ăn. Lưới càng phức tạp thì quần xã càng ổn định.",
  },
  {
    id: "hst-10",
    question: "Hệ sinh thái nào sau đây là hệ sinh thái nhân tạo?",
    options: ["Rừng mưa nhiệt đới", "Rạn san hô", "Đồng ruộng trồng lúa", "Đồng rêu hàn đới"],
    answer: 2,
    explanation:
      "Đồng ruộng, ao nuôi cá, rừng trồng, thành phố… là hệ sinh thái nhân tạo do con người tạo ra và duy trì, cần bổ sung năng lượng và vật chất (phân bón, tưới tiêu, chăm sóc).",
  },
  {
    id: "hst-11",
    question: "Trong chu trình cacbon, CO₂ từ môi trường đi vào quần xã sinh vật chủ yếu thông qua",
    options: ["Hô hấp của động vật", "Quá trình quang hợp", "Sự phân giải của vi sinh vật", "Đốt cháy nhiên liệu"],
    answer: 1,
    explanation:
      "Thực vật và các sinh vật quang hợp hấp thụ CO₂ để tổng hợp chất hữu cơ. Hô hấp, phân giải và đốt nhiên liệu là các con đường trả CO₂ lại môi trường.",
  },
  {
    id: "hst-12",
    question: "Vi khuẩn Rhizobium sống cộng sinh trong nốt sần rễ cây họ Đậu có vai trò",
    options: [
      "chuyển NO₃⁻ thành N₂",
      "cố định N₂ trong không khí thành dạng đạm cây hấp thụ được",
      "phân giải xác thực vật thành CO₂",
      "gây bệnh cho cây họ Đậu",
    ],
    answer: 1,
    explanation:
      "Rhizobium cố định nitơ phân tử (N₂) thành NH₄⁺ cung cấp cho cây, đổi lại nhận chất hữu cơ từ cây. Quá trình chuyển NO₃⁻ thành N₂ là phản nitrat hóa do vi khuẩn khác thực hiện.",
  },
  {
    id: "hst-13",
    question: "Diễn thế nguyên sinh là diễn thế",
    options: [
      "khởi đầu từ môi trường chưa có sinh vật",
      "xảy ra ở môi trường đã có quần xã sinh vật từng sống",
      "luôn dẫn tới quần xã bị suy thoái",
      "chỉ xảy ra do tác động của con người",
    ],
    answer: 0,
    explanation:
      "Diễn thế nguyên sinh bắt đầu từ môi trường trống trơn (đá mới hình thành, đảo núi lửa…), qua các quần xã tiên phong rồi dần đến quần xã đỉnh cực. Diễn thế thứ sinh xảy ra ở nơi quần xã cũ đã bị phá hủy.",
  },
  {
    id: "hst-14",
    question: "Mối quan hệ giữa nấm và tảo trong địa y là quan hệ",
    options: ["Kí sinh", "Cạnh tranh", "Cộng sinh", "Hội sinh"],
    answer: 2,
    explanation:
      "Trong địa y, tảo quang hợp cung cấp chất hữu cơ, nấm hút nước và muối khoáng cho tảo. Cả hai cùng có lợi và gắn bó chặt chẽ — đó là quan hệ cộng sinh.",
  },
  {
    id: "hst-15",
    question: "Khu sinh học trên cạn có độ đa dạng sinh học cao nhất là",
    options: ["Hoang mạc", "Thảo nguyên", "Rừng lá kim phương Bắc", "Rừng mưa nhiệt đới"],
    answer: 3,
    explanation:
      "Rừng mưa nhiệt đới có nhiệt độ cao, lượng mưa lớn quanh năm, thảm thực vật nhiều tầng nên có số lượng loài phong phú nhất trong các khu sinh học trên cạn.",
  },
  {
    id: "hst-16",
    question: "Hiện tượng khống chế sinh học trong quần xã là",
    options: [
      "số lượng cá thể của một loài bị kìm hãm ở mức nhất định do quan hệ giữa các loài",
      "một loài bị tiêu diệt hoàn toàn bởi loài khác",
      "con người dùng thuốc hóa học để diệt sâu bệnh",
      "các loài cùng tăng số lượng không giới hạn",
    ],
    answer: 0,
    explanation:
      "Do quan hệ hỗ trợ hoặc đối kháng (ví dụ: vật ăn thịt – con mồi), số lượng cá thể của mỗi loài dao động quanh một mức cân bằng. Đây là cơ sở của biện pháp đấu tranh sinh học.",
  },
  {
    id: "hst-17",
    question: "Sinh vật nào sau đây KHÔNG phải là sinh vật tiêu thụ?",
    options: ["Thỏ", "Hổ", "Cây lúa", "Sâu ăn lá"],
    answer: 2,
    explanation:
      "Cây lúa là thực vật quang hợp nên là sinh vật sản xuất. Thỏ và sâu ăn lá là sinh vật tiêu thụ bậc 1, hổ là sinh vật tiêu thụ bậc cao.",
  },
  {
    id: "hst-18",
    question:
      "Thuốc trừ sâu DDT ngấm vào chuỗi thức ăn: Tảo → Giáp xác → Cá nhỏ → Cá lớn → Chim bói cá. Nồng độ DDT trong cơ thể sẽ cao nhất ở",
    options: ["Tảo", "Giáp xác", "Cá nhỏ", "Chim bói cá"],
    answer: 3,
    explanation:
      "Đây là hiện tượng khuếch đại sinh học: chất độc khó phân hủy tích lũy trong mô và tăng nồng độ dần qua mỗi bậc dinh dưỡng, cao nhất ở sinh vật đứng cuối chuỗi.",
  },
  {
    id: "hst-19",
    question: "Nguyên nhân chủ yếu làm gia tăng hiệu ứng nhà kính hiện nay là",
    options: [
      "Nồng độ O₂ trong khí quyển tăng",
      "Nồng độ CO₂ tăng do đốt nhiên liệu hóa thạch và phá rừng",
      "Diện tích rừng trồng tăng nhanh",
      "Hoạt động của sinh vật phân giải giảm",
    ],
    answer: 1,
    explanation:
      "Đốt than, dầu, khí đốt và phá rừng làm lượng CO₂ (cùng CH₄, N₂O…) trong khí quyển tăng, giữ nhiệt bức xạ của Trái Đất, làm nhiệt độ toàn cầu tăng.",
  },
  {
    id: "hst-20",
    question: "Biện pháp nào sau đây góp phần bảo vệ và sử dụng bền vững hệ sinh thái?",
    options: [
      "Phá rừng làm nương rẫy",
      "Săn bắt động vật hoang dã quý hiếm",
      "Xây dựng khu bảo tồn và trồng rừng",
      "Sử dụng tràn lan thuốc trừ sâu hóa học",
    ],
    answer: 2,
    explanation:
      "Xây dựng khu bảo tồn, vườn quốc gia, trồng và bảo vệ rừng giúp duy trì đa dạng sinh học và cân bằng sinh thái. Các phương án còn lại đều gây suy thoái hệ sinh thái.",
  },
];
