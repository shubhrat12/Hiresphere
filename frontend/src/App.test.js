import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ResumeMatch from "./pages/ResumeMatch";
import { extractPdfText } from "./analysis/pdfExtraction";

jest.mock("./analysis/pdfExtraction", () => ({ extractPdfText: jest.fn() }));

test("anonymous user can compare text, see evidence and clear it", () => {
  render(<ResumeMatch />);
  fireEvent.change(screen.getByLabelText("Resume text"), { target: {value:"Built Python services."} });
  fireEvent.change(screen.getByLabelText("Job description"), { target: {value:"Python and Docker required"} });
  fireEvent.click(screen.getByRole("button",{name:"Compare skills"}));
  expect(screen.getByText("50%")).toBeInTheDocument();
  expect(screen.getAllByText("Built Python services.")).toHaveLength(2);
  expect(screen.getByText("Not found")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Clear text"}));
  expect(screen.getByLabelText("Resume text")).toHaveValue("");
  expect(screen.queryByText("50%")).not.toBeInTheDocument();
});

test("imports PDF text locally and displays parsing diagnostics", async () => {
  extractPdfText.mockResolvedValueOnce({
    text: "Built Python services from an imported resume.",
    diagnostics: {
      fileName: "resume.pdf",
      warnings: [{code:"local-processing",severity:"info",message:"Extracted 47 characters from 1 page in this browser."}],
    },
  });
  render(<ResumeMatch />);
  const file = new File(["pdf"], "resume.pdf", {type:"application/pdf"});
  fireEvent.change(screen.getByLabelText("Import PDF"), {target:{files:[file]}});
  await waitFor(() => expect(screen.getByLabelText("Resume text")).toHaveValue("Built Python services from an imported resume."));
  expect(screen.getByLabelText("PDF parsing diagnostics")).toHaveTextContent("resume.pdf");
  expect(extractPdfText).toHaveBeenCalledWith(file);
});

test("text comparison does not make a network request", () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn();
  try {
    render(<ResumeMatch />);
    fireEvent.change(screen.getByLabelText("Resume text"), {target:{value:"Built Python services."}});
    fireEvent.change(screen.getByLabelText("Job description"), {target:{value:"Python required."}});
    fireEvent.click(screen.getByRole("button",{name:"Compare skills"}));
    expect(global.fetch).not.toHaveBeenCalled();
  } finally {
    global.fetch = originalFetch;
  }
});

test("empty input produces an error rather than a score", () => {
  render(<ResumeMatch />);
  fireEvent.click(screen.getByRole("button",{name:"Compare skills"}));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter both resume text");
});

test("unsupported postings receive no numerical score", () => {
  render(<ResumeMatch />);
  fireEvent.change(screen.getByLabelText("Resume text"), {target:{value:"Python"}});
  fireEvent.change(screen.getByLabelText("Job description"), {target:{value:"Dental assistant"}});
  fireEvent.click(screen.getByRole("button",{name:"Compare skills"}));
  expect(screen.getByText("No recognized technical skills found")).toBeInTheDocument();
});

test("editing inputs invalidates old results", () => {
  render(<ResumeMatch />);
  fireEvent.click(screen.getByRole("button",{name:"Try example"}));
  fireEvent.click(screen.getByRole("button",{name:"Compare skills"}));
  expect(screen.getByRole("heading",{name:"Your comparison"})).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Resume text"), {target:{value:"New text"}});
  expect(screen.queryByRole("heading",{name:"Your comparison"})).not.toBeInTheDocument();
});
