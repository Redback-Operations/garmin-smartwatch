import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import "./Upload.css";
import { readFitFile } from "../utils/readFitFile";

function UploadIcon() {
  return (
    <svg aria-hidden="true" className="upload-icon" viewBox="0 0 48 48" fill="none">
      <path
        d="M24 31V10m0 0-8 8m8-8 8 8M11 29v8a2 2 0 0 0 2 2h22a2 2 0 0 0 2-2v-8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg aria-hidden="true" className="upload-file-icon" viewBox="0 0 24 24" fill="none">
      <path
        d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10l-7-7Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M13 3v7h7M8 15h8M8 18h5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Upload() {
  const navigate = useNavigate();
  const submissionInFlight = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [runnerId, setRunnerId] = useState("");
  const [error, setError] = useState("");
  const [submitPhase, setSubmitPhase] = useState<"reading" | "saving" | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => () => submissionInFlight.current?.abort(), []);

  function selectFile(selectedFile: File | undefined) {
    if (!selectedFile || submissionInFlight.current) return;

    if (!selectedFile.name.toLowerCase().endsWith(".fit")) {
      setFile(null);
      setError("That file type isn’t supported. Choose a .fit file to continue.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFile(selectedFile);
    setError("");
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    selectFile(event.target.files?.[0]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const runner = runnerId.trim();
    if (!file || !runner || submissionInFlight.current) return;

    const controller = new AbortController();
    submissionInFlight.current = controller;
    setError("");
    setSubmitPhase("reading");

    try {
      let run;
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (controller.signal.aborted) return;
        run = readFitFile(bytes, runner);
      } catch (readError) {
        setError(readError instanceof Error ? readError.message : "Could not read this FIT file. Select it again.");
        return;
      }

      setSubmitPhase("saving");
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(run),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 400) {
        setError("The run could not be saved. Check the Runner ID (for example, R001) or choose another FIT file.");
        return;
      }
      if (response.status === 413) {
        setError("This run is too large to save. Choose a smaller activity file.");
        return;
      }
      if (response.status !== 201) throw new Error("Save failed");

      const saved = await response.json();
      const id: unknown = saved?.id;
      if (typeof id !== "string" || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
        throw new Error("Invalid saved run ID");
      }
      if (!controller.signal.aborted) navigate(`/runs/${id}`);
    } catch {
      if (controller.signal.aborted) return;
      setError("Could not confirm the save. Check your connection before trying again. A retry could create a duplicate run.");
    } finally {
      submissionInFlight.current = null;
      if (!controller.signal.aborted) setSubmitPhase(null);
    }
  }

  return (
    <div className="upload-page">
      <div className="upload-breadcrumb" aria-label="Breadcrumb">
        <span>Activities</span>
        <span aria-hidden="true">/</span>
        <span className="upload-breadcrumb-current">New run review</span>
      </div>

      <section className="upload-card" aria-labelledby="upload-page-title">
        <div className="upload-card-heading">
          <span className="upload-eyebrow">RUN ANALYSIS</span>
          <h1 id="upload-page-title">Start a run review</h1>
          <p className="upload-intro">
            Add your runner’s activity file and we’ll get things ready for a
            closer look.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="upload-field-group">
            <label className="upload-field-label" htmlFor="runner-id">
              Runner ID <span className="upload-required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="runner-id"
              name="runnerId"
              type="text"
              autoComplete="off"
              placeholder="e.g. RUN-2048"
              aria-describedby="runner-id-privacy"
              value={runnerId}
              disabled={submitPhase !== null}
              onChange={(event) => {
                setRunnerId(event.target.value);
              }}
              required
            />
          </div>

          <p id="runner-id-privacy" className="upload-file-hint">

            Use an anonymous runner ID. Do not enter real names or personal information.

          </p>

          <div className="upload-field-group upload-file-field">
            <span className="upload-field-label" id="file-label">
              Activity file <span className="upload-required-mark" aria-hidden="true">*</span>
            </span>
            <input
              ref={fileInputRef}
              className="upload-visually-hidden"
              id="fit-file"
              name="fitFile"
              type="file"
              accept=".fit"
                disabled={submitPhase !== null}
              aria-labelledby="file-label"
              aria-describedby={error ? "file-error" : file ? undefined : "file-hint"}
              onChange={handleFileChange}
            />
            <div
              className={`upload-drop-zone${isDragging ? " is-dragging" : ""}${error ? " has-error" : ""}${file ? " has-file" : ""}`}
              onDragEnter={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                if (
                  !(event.relatedTarget instanceof Node) ||
                  !event.currentTarget.contains(event.relatedTarget)
                ) {
                  setIsDragging(false);
                }
              }}
              onDrop={handleDrop}
            >
              {file ? (
                <div className="upload-selected-file">
                  <span className="upload-file-icon-wrap"><FileIcon /></span>
                  <span className="upload-file-details">
                    <span className="upload-file-name">{file.name}</span>
                    <span className="upload-file-size">{formatFileSize(file.size)}</span>
                  </span>
                  <button
                    type="button"
                    className="upload-remove-file"
                    disabled={submitPhase !== null}
                    aria-label={`Remove ${file.name}`}
                    onClick={() => {
                      setFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <span className="upload-icon-wrap"><UploadIcon /></span>
                  <div className="upload-drop-copy">
                    <p className="upload-drop-title">Drop your FIT file here</p>
                    <p className="upload-drop-subtitle">or choose one from your device</p>
                  </div>
                  <button
                    type="button"
                    className="upload-choose-button"
                    disabled={submitPhase !== null}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose file
                  </button>
                  <p className="upload-file-hint" id="file-hint">FIT files only · .fit</p>
                </>
              )}
            </div>
            {error && <p className="upload-error-message" id="file-error" role="alert">{error}</p>}
          </div>

          <div className="upload-form-footer">
            <p className="upload-privacy-note">
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
                <path
                  d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2m-8 0h9v7h-9V7Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Your activity file stays private.
            </p>
            <button
              type="submit"
              className="upload-submit-button"
              disabled={!file || !runnerId.trim() || submitPhase !== null}
            >
              {submitPhase === "saving" ? "Saving…" : submitPhase === "reading" ? "Reading FIT…" : "Upload"}
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                <path
                  d="M4 10h12m-5-5 5 5-5 5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
          {submitPhase && (
            <p className="upload-notice-message" role="status">
              {submitPhase === "saving" ? "Saving run…" : "Reading activity file…"}
            </p>
          )}
        </form>
      </section>

      <p className="upload-help-note">
        Need help finding an activity file? Export the run from Garmin Connect
        as an original FIT file.
      </p>
    </div>
  );
}
