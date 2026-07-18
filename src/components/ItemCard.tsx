"use client";

interface ItemCardProps {
    type: "lost" | "found";
    category: string;
    description: string;
    photoUrl: string;
    pickupPoint?: string | null;
    status: "open" | "claimed" | "archived";
    createdAt: Date | null;
}

export default function ItemCard({
    type,
    category,
    description,
    photoUrl,
    pickupPoint,
    status,
    createdAt,
}: ItemCardProps) {
    const timeAgo = createdAt ? getTimeAgo(createdAt) : "";

    return (
        <article className="item-card">
            <div className="item-card-image">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl} alt={description} loading="lazy" />
                <span className={`item-card-type ${type}`}>
                    {type === "lost" ? "Lost" : "Found"}
                </span>
            </div>

            <div className="item-card-body">
                <div className="item-card-category">{category}</div>
                <p className="item-card-desc">{description}</p>

                {type === "found" && pickupPoint && (
                    <div className="pickup-point">📍 Pick up: {pickupPoint}</div>
                )}

                <div className="item-card-footer">
                    <span className={`status-badge ${status}`}>
                        {status === "open" ? "● Open" : status === "claimed" ? "● Claimed" : "● Archived"}
                    </span>
                    <span>{timeAgo}</span>
                </div>
            </div>
        </article>
    );
}

function getTimeAgo(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
}
