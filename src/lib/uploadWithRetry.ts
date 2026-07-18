import {
    ref,
    uploadBytesResumable,
    getDownloadURL,
    UploadTask,
} from "firebase/storage";
import { getFirebaseStorage } from "./firebase";

export interface UploadProgress {
    /** 0–100 */
    percent: number;
    state: "running" | "paused" | "error" | "success";
}

/**
 * Upload a file to Firebase Storage with automatic retry on network failure.
 *
 * @param file        – The compressed Blob/File to upload
 * @param path        – Storage path, e.g. "items/<uuid>"
 * @param onProgress  – Callback for upload progress
 * @param maxRetries  – Maximum retry attempts (default 3)
 * @returns           – Download URL on success
 */
export async function uploadWithRetry(
    file: File | Blob,
    path: string,
    onProgress?: (p: UploadProgress) => void,
    maxRetries = 3
): Promise<string> {
    let attempt = 0;

    const tryUpload = (): Promise<string> =>
        new Promise((resolve, reject) => {
            attempt++;
            const storageRef = ref(getFirebaseStorage(), path);
            const task: UploadTask = uploadBytesResumable(storageRef, file);

            task.on(
                "state_changed",
                (snapshot) => {
                    const percent = Math.round(
                        (snapshot.bytesTransferred / snapshot.totalBytes) * 100
                    );
                    onProgress?.({
                        percent,
                        state: snapshot.state === "running" ? "running" : "paused",
                    });
                },
                async (error) => {
                    const retryable =
                        error.code === "storage/retry-limit-exceeded" ||
                        error.code === "storage/canceled" ||
                        error.code === "storage/unknown" ||
                        error.code === "storage/server-file-wrong-size";

                    if (retryable && attempt < maxRetries) {
                        const delay = Math.pow(2, attempt - 1) * 1000;
                        onProgress?.({ percent: 0, state: "error" });
                        await new Promise((r) => setTimeout(r, delay));
                        resolve(tryUpload());
                    } else {
                        onProgress?.({ percent: 0, state: "error" });
                        reject(
                            new Error(
                                `Upload failed after ${attempt} attempt(s): ${error.message}`
                            )
                        );
                    }
                },
                async () => {
                    const url = await getDownloadURL(task.snapshot.ref);
                    onProgress?.({ percent: 100, state: "success" });
                    resolve(url);
                }
            );
        });

    return tryUpload();
}
