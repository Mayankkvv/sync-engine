const express = require("express");
const request = require("supertest");
const Document = require("../models/Document");
const OperationLog = require("../models/OperationLog");
const { replayOperations, toText } = require("../crdt/crdt");

jest.mock("../middleware/auth", () => (req, res, next) => {
  req.userId = "owner";
  next();
});
jest.mock("../models/Document", () => ({ create: jest.fn(), deleteOne: jest.fn() }));
jest.mock("../models/OperationLog", () => ({ create: jest.fn() }));

const app = express();
app.use(express.json());
app.use("/documents", require("./documentRoutes"));

beforeEach(() => {
  jest.clearAllMocks();
  Document.create.mockImplementation(data => ({
    ...data, _id: "doc", toObject: () => data,
  }));
});

test.each([
  ["meeting", "Weekly Sync Notes", "## Agenda"],
  ["api", "Sync API Specification", "# POST /v1/sync/events"],
])("creates %s with replayable initial history", async (template, title, prefix) => {
  const { body } = await request(app).post("/documents").send({ template }).expect(201);
  expect(body.title).toBe(title);
  expect(body.content.startsWith(prefix)).toBe(true);
  expect(toText(body.characters)).toBe(body.content);
  const [log] = OperationLog.create.mock.calls[0];
  expect(log.documentId).toBe("doc");
  expect(toText(replayOperations([log.operations]))).toBe(body.content);
});

test("blank documents keep empty history", async () => {
  await request(app).post("/documents").send({ template: "blank", content: "" }).expect(201);
  expect(OperationLog.create).not.toHaveBeenCalled();
});

test("removes incomplete template if recording history fails", async () => {
  OperationLog.create.mockRejectedValueOnce(new Error("History unavailable"));
  await request(app).post("/documents").send({ template: "meeting" }).expect(500);
  expect(Document.deleteOne).toHaveBeenCalledWith({ _id: "doc" });
});
