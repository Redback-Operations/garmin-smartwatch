import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./Upload.css";
import { readFitFile } from "../utils/readFitFile";
import { validateRunData, type RunQualityReport } from "../utils/validateRunData";
import type { RunData } from "../types/run";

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
  const { hash, key } = useLocation();
  const guideRef = useRef<HTMLDetailsElement>(null);
  const submissionInFlight = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [runnerId, setRunnerId] = useState("");
  const [error, setError] = useState("");
  const [submitPhase, setSubmitPhase] = useState<"reading" | "saving" | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingRun, setPendingRun] = useState<RunData | null>(null);
  const [qualityReport, setQualityReport] = useState<RunQualityReport | null>(null);

  useEffect(() => () => submissionInFlight.current?.abort(), []);

  useEffect(() => {
    const guide = guideRef.current;
    if (!guide || hash !== `#${guide.id}`) return;

    guide.open = true;
    const frame = requestAnimationFrame(() => {
      // The sticky navigation can wrap onto multiple lines.
      const headerHeight = document.querySelector(".app-header")?.clientHeight ?? 0;
      window.scrollBy(0, guide.getBoundingClientRect().top - headerHeight - 16);
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, key]);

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
    setPendingRun(null);
    setQualityReport(null);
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

    try {
      if (!pendingRun) {
        setSubmitPhase("reading");

        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          if (controller.signal.aborted) return;

          const run = readFitFile(bytes, runner);
          if (controller.signal.aborted) return;

          const report = validateRunData(run);
          setPendingRun(run);
          setQualityReport(report);
        } catch (readError) {
          if (controller.signal.aborted) return;
          setError(
            readError instanceof Error
              ? readError.message
              : "Could not read this FIT file. Select it again.",
          );
        }

        return;
      }

      setSubmitPhase("saving");

      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pendingRun),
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

      if (
        typeof id !== "string" ||
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(Number(id))
      ) {
        throw new Error("Invalid saved run ID");
      }

      if (!controller.signal.aborted) navigate(`/runs/${id}`);
    } catch {
      if (controller.signal.aborted) return;
      setError("Could not confirm the save. Check your connection before trying again. A retry could create a duplicate run.");
    } finally {
      if (submissionInFlight.current === controller) {
        submissionInFlight.current = null;
      }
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
                setPendingRun(null);
                setQualityReport(null);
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
                      setPendingRun(null);
                      setQualityReport(null);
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

          {qualityReport && (
            <section
              className={`upload-quality-report is-${qualityReport.status}`}
              aria-labelledby="quality-report-title"
              aria-live="polite"
            >
              <h2 id="quality-report-title">Data quality check</h2>
              <p className="upload-quality-status">
                {qualityReport.status === "passed"
                  ? "Passed — no data quality issues found."
                  : qualityReport.status === "warnings"
                    ? "Warnings — some measurements are missing."
                    : "Issues found — please review the results."}
              </p>

              {qualityReport.issues.length > 0 && (
                <div>
                  <h3>Issues</h3>
                  <ul>
                    {qualityReport.issues.map((finding, index) => (
                      <li key={`${finding.code}-${index}`}>{finding.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {qualityReport.warnings.length > 0 && (
                <div>
                  <h3>Warnings</h3>
                  <ul>
                    {qualityReport.warnings.map((finding, index) => (
                      <li key={`${finding.code}-${index}`}>{finding.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="upload-quality-note">
                Missing measurements do not necessarily mean the activity is invalid.
                Review the results before saving.
              </p>
            </section>
          )}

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
              {submitPhase === "saving" ? "Saving…" : submitPhase === "reading" ? "Checking…" : pendingRun ? "Save Run" : "Check Data Quality"}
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

      <details className="upload-fit-guide" id="fit-export-guide" ref={guideRef}>
        <summary>How do I get my FIT file?</summary>
        <div className="upload-guide-content">
          <p>You’ll need a <strong>.fit</strong> file from a recorded run.</p>

          <h2>Download your run on a computer</h2>
          <ol>
            <li>Save the run on your watch and sync it with Garmin Connect.</li>
            <li>
              Open <a href="https://connect.garmin.com/" target="_blank" rel="noopener noreferrer">Garmin Connect</a>{" "}
              on your computer and sign in to the account that contains the run.
            </li>
            <li>From the left menu, select <strong>Activities</strong>, then <strong>All Activities</strong>.</li>
            <li>Select the name of the run you want to upload.</li>
            <li>Select the <strong>settings gear</strong> in the top-right corner of the activity page.</li>
            <li>Choose <strong>Export File</strong> to download the original activity file.</li>
            <li>
              Check your <strong>Downloads</strong> folder or the location you chose.
              Garmin Connect may download a ZIP file containing the original .fit file.
            </li>
          </ol>

          <h2>Downloaded a ZIP file?</h2>
          <p>If you already have a <strong>.fit</strong> file, skip extraction. If the file ends in <strong>.zip</strong>:</p>
          <ul>
            <li><strong>Windows:</strong> Right-click the ZIP file, select <strong>Extract All</strong> and follow the prompts.</li>
            <li><strong>Mac:</strong> Double-click the ZIP file.</li>
          </ul>
          <p>Open the extracted folder and find the .fit file.</p>

          <h2>Upload your FIT file</h2>
          <p>
            Return here, enter the assigned <strong>Runner ID</strong> and select <strong>Choose file</strong>.
            Choose the .fit file, not the ZIP archive, then select <strong>Upload</strong>.
          </p>

          <h2>Using your phone?</h2>
          <p>Open the Garmin Connect app and let your paired watch sync. To check the run is there:</p>
          <ol>
            <li>Select <strong>More</strong> in the bottom-right corner.</li>
            <li>Select <strong>Activities</strong>, then <strong>All Activities</strong>.</li>
            <li>Open your run.</li>
          </ol>
          <p>Sharing an activity link won’t give you the original .fit file.</p>
          <p>
            Try signing in to <a href="https://connect.garmin.com/" target="_blank" rel="noopener noreferrer">Garmin Connect</a>{" "}
            in your phone’s web browser and following the website export steps above.
            If the export option is unavailable, use a computer instead.
          </p>

          <h2>Can’t find a FIT file?</h2>
          <p>
            Check that you chose <strong>Export File</strong>. The original is usually a .fit file,
            but a run imported from another service may have a different format.
          </p>
          <p>
            Only running activities in .fit format are accepted here. You can’t upload CSV,
            GPX, TCX or ZIP files directly. Renaming a file won’t convert it.
          </p>

          <h2>Forerunner 165 recording settings</h2>
          <p>
            The default <strong>Smart</strong> setting allows longer recordings.
            For more detail in future run reviews, switch to <strong>Every Second</strong>.
          </p>
          <ol>
            <li>Press and hold <strong>UP</strong> on your watch.</li>
            <li>Select <strong>System</strong>, then <strong>Data Recording</strong>.</li>
            <li>Choose <strong>Every Second</strong>.</li>
          </ol>
          <p>
            More frequent data points can help you see short changes in cadence.
            Some measurements may still be missing, and very long activities may not
            record in full. This setting won’t change past runs.
          </p>

          <p>
            Some other Garmin watches, including the Forerunner 735XT, also offer
            Every Second recording. Check your model’s manual for the steps.
          </p>

          <h2>Official Garmin help</h2>
          <ul>
            <li><a href="https://support.garmin.com/en-US/?faq=W1TvTPW8JZ6LfJSfK512Q8&amp;identifier=1555457&amp;tab=topics" target="_blank" rel="noopener noreferrer">Download an activity from Garmin Connect</a></li>
            <li><a href="https://www8.garmin.com/manuals/webhelp/GUID-607F08F6-33FC-40BF-9727-84E54043D82D/EN-US/GUID-0DC94101-1486-420B-8EA5-EFF3B32C3B0D.html" target="_blank" rel="noopener noreferrer">Sync your Forerunner 165</a></li>
            <li><a href="https://www8.garmin.com/manuals/webhelp/GUID-607F08F6-33FC-40BF-9727-84E54043D82D/EN-US/GUID-AF421384-7597-4D79-9D4B-AD4AEB53A2E2.html" target="_blank" rel="noopener noreferrer">Forerunner 165 recording settings</a></li>
          </ul>
        </div>
      </details>
    </div>
  );
}
