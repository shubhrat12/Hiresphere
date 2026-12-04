import { extractPdfText, PDF_LIMITS } from "./pdfExtraction";

function fileLike({ name = "resume.pdf", type = "application/pdf", size = 100, bytes = [1, 2, 3] } = {}) {
  return { name, type, size, arrayBuffer: async () => Uint8Array.from(bytes).buffer };
}

function fakePdfJs(pages) {
  const destroy = jest.fn();
  const cleanup = jest.fn();
  return {
    destroy,
    cleanup,
    module: {
      GlobalWorkerOptions: {},
      getDocument: () => ({
        promise: Promise.resolve({
          numPages: pages.length,
          getPage: async page => ({ getTextContent: async () => ({ items: pages[page - 1] }), cleanup }),
        }),
        destroy,
      }),
    },
  };
}

test("extracts selectable PDF text and reports local diagnostics", async () => {
  const fake = fakePdfJs([
    [{ str: "Built Python services", transform: [1, 0, 0, 1, 10, 100], hasEOL: true }],
    [{ str: "Skills: Docker", transform: [1, 0, 0, 1, 10, 100] }],
  ]);
  const result = await extractPdfText(fileLike(), { loadPdfJs: async () => fake.module });
  expect(result.text).toBe("Built Python services\n\nSkills: Docker");
  expect(result.diagnostics).toMatchObject({ pages: 2, characters: 37 });
  expect(result.diagnostics.warnings.at(-1).code).toBe("local-processing");
  expect(fake.destroy).toHaveBeenCalled();
});

test("flags PDFs with no selectable text", async () => {
  const fake = fakePdfJs([[]]);
  const result = await extractPdfText(fileLike(), { loadPdfJs: async () => fake.module });
  expect(result.text).toBe("");
  expect(result.diagnostics.warnings.map(item => item.code)).toContain("no-text");
});

test.each([
  [fileLike({ name: "resume.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), /only pdf/i],
  [fileLike({ size: PDF_LIMITS.maxBytes + 1 }), /5 mb/i],
  [fileLike({ size: 0 }), /empty/i],
])("rejects an invalid or out-of-bounds file", async (file, message) => {
  await expect(extractPdfText(file, { loadPdfJs: async () => ({}) })).rejects.toThrow(message);
});

test("rejects PDFs beyond the page bound and cleans up", async () => {
  const fake = fakePdfJs(Array.from({ length: PDF_LIMITS.maxPages + 1 }, () => []));
  await expect(extractPdfText(fileLike(), { loadPdfJs: async () => fake.module })).rejects.toThrow(/20 pages/i);
  expect(fake.destroy).toHaveBeenCalled();
});

test("applies one deadline to the complete extraction", async () => {
  await expect(extractPdfText(fileLike(), {
    loadPdfJs: () => new Promise(() => {}),
    timeoutMs: 5,
  })).rejects.toThrow(/took too long/i);
});
