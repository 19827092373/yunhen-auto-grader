export interface OcrResult {
  rawText: string;
}

export async function recognizeTextFromImage(_imageBase64: string): Promise<OcrResult> {
  return {
    rawText: "",
  };
}
