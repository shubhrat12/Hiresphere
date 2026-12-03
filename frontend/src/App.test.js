import { render, screen, fireEvent } from "@testing-library/react";
import ResumeMatch from "./pages/ResumeMatch";

test("anonymous user can compare text, see evidence and clear it", () => {
  render(<ResumeMatch />);
  fireEvent.change(screen.getByLabelText("Resume text"), { target: {value:"Built Python services."} });
  fireEvent.change(screen.getByLabelText("Job description"), { target: {value:"Python and Docker required"} });
  fireEvent.click(screen.getByRole("button",{name:"Compare skills"}));
  expect(screen.getByText("50%")).toBeInTheDocument();
  expect(screen.getByText("Built Python services.")).toBeInTheDocument();
  expect(screen.getByText("Not found")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Clear text"}));
  expect(screen.getByLabelText("Resume text")).toHaveValue("");
  expect(screen.queryByText("50%")).not.toBeInTheDocument();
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
