/** บันทึกไฟล์ลงเครื่องบนเว็บ ใช้เมื่อเครื่องนั้นแชร์ไฟล์ไม่ได้ */
export function download(file: File) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000); // เบราว์เซอร์ยังอ่านไฟล์อยู่หลังคลิก
}
