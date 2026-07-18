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
    "Documents",
    "Other",
];

const PICKUP_POINTS = [
    "Security Desk",
    "Lost & Found Office",
    "Other",
];

export default function PostFoundPage() {
    const { user } = useAuth();
    const router = useRouter();

    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [pickupPoint, setPickupPoint] = useState("");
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
            setError("Please upload a photo of the found item.");
            return;
        }
        if (!category) {
            setError("Please select a category.");
            return;
        }
        if (!pickupPoint) {
            setError("Please select a pick-up point.");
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
                type: "found",
                category,
                description,
                photoUrl,
                pickupPoint,
                status: "open",
                reportedBy: user.uid,
                createdAt: serverTimestamp(),
            });

            toast.success("Found item posted! The owner can now find it on the feed.");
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

    if (!user) {
        return (
            <div className="form-page">
                <div className="form-card" style={{ textAlign: "center" }}>
                    <h2>Sign in required</h2>
                    <p className="subtitle">You need to log in to post a found item.</p>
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
                <h2>🟢 Post a Found Item</h2>
                <p className="subtitle">
                    Help someone recover their belongings — add the item and where to
                    pick it up.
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
                        <label htmlFor="found-category">Category</label>
                        <select
                            id="found-category"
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
                        <label htmlFor="found-description">Description</label>
                        <textarea
                            id="found-description"
                            placeholder="Describe the item — where you found it, any identifying details…"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                            minLength={10}
                        />
                    </div>

                    {/* Pick-up point */}
                    <div className="form-group">
                        <label htmlFor="pickup-point">Pick-up Point</label>
                        <select
                            id="pickup-point"
                            value={pickupPoint}
                            onChange={(e) => setPickupPoint(e.target.value)}
                            required
                        >
                            <option value="" disabled>
                                Where can the owner collect it?
                            </option>
                            {PICKUP_POINTS.map((p) => (
                                <option key={p} value={p}>
                                    {p}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={submitting}
                        style={{ width: "100%" }}
                    >
                        {submitting ? "Submitting…" : "Post Found Item"}
                    </button>
                </form>
            </div>
        </div>
    );
}
