// Draws a typed name in the script font onto a transparent PNG and returns it as a data URL.
export async function renderTypedSignature(text: string, family: string): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 180;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The signature could not be drawn.");
  // A face in the family list that cannot load (the size-adjusted fallback) rejects the whole call; draw with whatever is ready.
  await document.fonts.load("90px " + family, text).catch(() => []);
  context.font = "90px " + family;
  context.fillStyle = "#1E2A5A";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 40);
  return canvas.toDataURL("image/png");
}
