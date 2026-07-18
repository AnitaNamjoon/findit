"use client";

import { useState, FormEvent, ChangeEvent, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { uploadWithRetry, UploadProgress } from "@/lib/uploadWithRetry";
import imageCompression from "browser-image-compression";
import toast from "react-hot-toast";

const CATEGORIES = [
    "Electronics",
    "ID/Documents",
    "Keys",
    "Wallet",
    "Clothing",
    "Books",
    "Bags",
    "Other",
];

export default function ReportLostPage() {
    const { user } = useAuth();
    const router = useRouter();

    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const fileRef = useRef<HTMLInputElement>(null);

    const handlePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            // Compress to ≤ 200 KB
            const compressed = await imageCompression(file, {
                maxSizeMB: 0.2,
                maxWidthOrHeight: 1200,
                useWebWorker: true,
            });
            const compressedFile = new File([compressed], file.name, {
                type: compressed.type,
            });
            setPhotoFile(compressedFile);
            setPhotoPreview(URL.createObjectURL(compressedFile));
        } catch {
            toast.error("Could not process the image. Please try another photo.");
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!user) {
            setError("You must be logged in.");
            return;
        }
        if (!photoFile) {
            setError("Please upload a photo of the item.");
            return;
        }
        if (!category) {
            setError("Please select a category.");
            return;
        }

        setError("");
        setSubmitting(true);

        try {
            // 1️⃣ Upload photo with retry
            const photoPath = `items/${Date.now()}_${photoFile.name}`;
            const photoUrl = await uploadWithRetry(
                photoFile,
                photoPath,
                (p) => setUploadProgress(p),
                3
            );

            // 2️⃣ Create Firestore document
            await addDoc(collection(getFirebaseDb(), "items"), {
                type: "lost",
                category,
                description,
                photoUrl,
                pickupPoint: null,
                status: "open",
                reportedBy: user.uid,
                createdAt: serverTimestamp(),
            });

            toast.success("Lost item reported! We hope you find it soon.");
            router.push("/");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Something went wrong.";
            setError(msg);
            toast.error("Upload failed — please try again.");
        } finally {
            setSubmitting(false);
            setUploadProgress(null);
        }
    };

    // Redirect if not logged in
    if (!user) {
        return (
            <div className="form-page">
                <div className="form-card" style={{ textAlign: "center" }}>
                    <h2>Sign in required</h2>
                    <p className="subtitle">You need to log in to report a lost item.</p>
                    <a href="/login" className="btn btn-primary">
                        Sign In
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div className="form-page">
            <div className="form-card" style={{ maxWidth: 520 }}>
                <h2>🔴 Report a Lost Item</h2>
                <p className="subtitle">
                    We&apos;ll add it to the live feed so the campus community can help.
                </p>

                {error && <div className="form-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    {/* Photo upload */}
                    <div className="form-group">
                        <label>Photo of Item</label>
                        <div
                            className="photo-upload"
                            onClick={() => fileRef.current?.click()}
                        >
                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/*"
                                onChange={handlePhoto}
                            />
                            {photoPreview ? (
                                <div className="photo-preview">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={photoPreview} alt="Preview" />
                                </div>
                            ) : (
                                <>
                                    <div className="icon">📷</div>
                                    <p>Tap to upload a photo (auto-compressed to ≈200 KB)</p>
                                </>
                            )}
                        </div>

                        {uploadProgress && uploadProgress.state === "running" && (
                            <>
                                <div className="progress-bar-container">
                                    <div
                                        className="progress-bar-fill"
                                        style={{ width: `${uploadProgress.percent}%` }}
                                    />
                                </div>
                                <div className="progress-label">
                                    Uploading… {uploadProgress.percent}%
                                </div>
                            </>
                        )}
                        {uploadProgress && uploadProgress.state === "error" && (
                            <div className="progress-label" style={{ color: "var(--accent-red)" }}>
                                ⚠ Upload interrupted — retrying automatically…
                            </div>
                        )}
                    </div>

                    {/* Category */}
                    <div className="form-group">
                        <label htmlFor="category">Category</label>
                        <select
                            id="category"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            required
                        >
                            <option value="" disabled>
                                Select a category
                            </option>
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Description */}
                    <div className="form-group">
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            placeholder="Describe the item — color, brand, where you last saw it…"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                            minLength={10}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={submitting}
                        style={{ width: "100%" }}
                    >
                        {submitting ? "Submitting…" : "Report Lost Item"}
                    </button>
                </form>
            </div>
        </div>
    );
}
