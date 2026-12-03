import { useState, type ChangeEvent } from "react";
import type {
    ActivityResponse,
    ActivityFormErrors,
    UpdateActivityRequest,
} from "../ActivitiesTypes";
import { ApiError } from "../../../api/ApiClient";
import {
    validateEditableFields,
    type EditableActivityFields,
} from "../ActivityValidation";
import type { DestinationOption } from "../../trips/trips";
import { formatDate } from "../../../shared/formatDate";

interface ActivityListProps {
    activities: ActivityResponse[];
    destinations: DestinationOption[];
    tripStartDate?: string;
    tripEndDate?: string;
    onUpdate: (id: number, data: UpdateActivityRequest) => Promise<void>;
    onDelete: (id: number) => Promise<void>;
}

// Activities without a date are grouped last.
const undatedKey = "undated";
const rowClass = "py-3 first:pt-0 last:pb-0";

const editInputClass =
    "w-full rounded-lg border border-[#c9b28a] bg-[#faf1dd] px-3 py-2 text-sm text-[#3b2d1a] focus:border-[#a9771f] focus:outline-none focus:ring-2 focus:ring-[#a9771f]/25";

function formatTime(time: string | null): string {
    // Backend returns "14:00:00"; we only show hours and minutes.
    return time ? time.slice(0, 5) : "Ingen tid";
}

function draftFromActivity(activity: ActivityResponse): EditableActivityFields {
    return {
        name: activity.name,
        activityDate: activity.activityDate ?? "",
        // An <input type="time"> needs "14:00", not "14:00:00".
        startTime: activity.startTime ? activity.startTime.slice(0, 5) : "",
        description: activity.description ?? "",
    };
}

// Sorts dates ascending, with activities without a time last within their day.
function sortKey(activity: ActivityResponse): string {
    const date = activity.activityDate ?? undatedKey;
    const time = activity.startTime ? activity.startTime.slice(0, 5) : "99:99";
    return `${date} ${time}`;
}

function groupByDate(
    activities: ActivityResponse[],
): Map<string, ActivityResponse[]> {
    const groups = new Map<string, ActivityResponse[]>();

    for (const activity of activities) {
        const key = activity.activityDate ?? undatedKey;
        const group = groups.get(key) ?? [];
        group.push(activity);
        groups.set(key, group);
    }

    return groups;
}

function TimeBadge({ time }: { time: string | null }) {
    return (
        <span className="mt-0.5 inline-flex min-w-[3.5rem] shrink-0 justify-center rounded-md bg-[#f0e2c4] px-2 py-1 text-xs font-semibold tabular-nums text-[#3b2d1a]">
            {formatTime(time)}
        </span>
    );
}

interface ActivityRowProps {
    activity: ActivityResponse;
    destinationLabel: string;
    onEdit: () => void;
    onDelete: (id: number) => Promise<void>;
}

function ActivityRow({
    activity,
    destinationLabel,
    onEdit,
    onDelete,
}: ActivityRowProps) {
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const handleDelete = async () => {
        if (!window.confirm("Vill du ta bort aktiviteten?")) return;

        setDeleting(true);
        setDeleteError("");
        try {
            await onDelete(activity.id);
        } catch (error) {
            console.error("Failed to delete activity:", error);
            setDeleteError("Kunde inte ta bort aktiviteten");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <li className={rowClass}>
            <div className="grid grid-cols-[3.5rem_1fr] gap-x-3 gap-y-1">
                <TimeBadge time={activity.startTime} />

                <div className="min-w-0">
                    <p className="font-semibold text-[#3b2d1a]">
                        {activity.name}
                        {destinationLabel && (
                            <span className="ml-2 text-sm font-normal text-[#77613f]">
                                · {destinationLabel}
                            </span>
                        )}
                    </p>
                    {activity.description && (
                        <p className="mt-1 text-sm text-[#77613f]">
                            {activity.description}
                        </p>
                    )}
                    <p className="mt-1 text-xs text-[#c9b28a]">
                        {activity.createdByName
                            ? `Skapad av ${activity.createdByName}`
                            : "Okänd skapare"}
                    </p>
                </div>

                <div className="col-start-2 mt-1 flex gap-2">
                    <button
                        type="button"
                        onClick={onEdit}
                        disabled={deleting}
                        className="rounded-md border border-[#d8c49e] px-2.5 py-1 text-xs font-medium text-[#77613f] transition hover:border-[#a9771f] hover:text-[#3b2d1a] disabled:opacity-50"
                    >
                        Redigera
                    </button>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={deleting}
                        className="rounded-md border border-[#d9a892] px-2.5 py-1 text-xs font-medium text-[#8a2f1f] transition hover:bg-[#f7e3da] disabled:opacity-50"
                    >
                        {deleting ? "Tar bort..." : "Ta bort"}
                    </button>
                </div>

                {deleteError && (
                    <p role="alert" className="col-start-2 text-sm text-[#8a2f1f]">
                        {deleteError}
                    </p>
                )}
            </div>
        </li>
    );
}

interface ActivityEditFormProps {
    activity: ActivityResponse;
    tripStartDate?: string;
    tripEndDate?: string;
    onSave: (data: UpdateActivityRequest) => Promise<void>;
    onCancel: () => void;
}

function ActivityEditForm({
    activity,
    tripStartDate,
    tripEndDate,
    onSave,
    onCancel,
}: ActivityEditFormProps) {
    const [draft, setDraft] = useState<EditableActivityFields>(() =>
        draftFromActivity(activity),
    );
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<ActivityFormErrors>({});

    const handleChange = (
        event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = event.target;
        setDraft((previous) => ({ ...previous, [name]: value }));
        setFieldErrors((previous) => ({ ...previous, [name]: undefined }));
        setError("");
    };

    const handleSave = async () => {
        const data = { ...draft, name: draft.name.trim() };
        const errors = validateEditableFields(data, tripStartDate, tripEndDate);
        setFieldErrors(errors);
        if (Object.keys(errors).length > 0) return;

        setSaving(true);
        setError("");
        try {
            await onSave({
                name: data.name,
                activityDate: data.activityDate,
                startTime: data.startTime || null,
                description: data.description || null,
            });
        } catch (err) {
            console.error("Failed to update activity:", err);
            setError(
                err instanceof ApiError && err.status === 400
                    ? err.message
                    : "Kunde inte spara aktiviteten",
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex flex-col gap-2">
            <input
                aria-label="Namn"
                name="name"
                value={draft.name}
                onChange={handleChange}
                className={editInputClass}
            />

            <div className="grid gap-2 sm:grid-cols-2">
                <input
                    aria-label="Datum"
                    type="date"
                    name="activityDate"
                    min={tripStartDate}
                    max={tripEndDate}
                    aria-invalid={!!fieldErrors.activityDate}
                    aria-describedby={
                        fieldErrors.activityDate
                            ? "activityDate-error-inline"
                            : undefined
                    }
                    value={draft.activityDate}
                    onChange={handleChange}
                    className={editInputClass}
                />
                <input
                    aria-label="Tid"
                    type="time"
                    name="startTime"
                    value={draft.startTime}
                    onChange={handleChange}
                    className={editInputClass}
                />
            </div>

            <textarea
                aria-label="Beskrivning"
                name="description"
                rows={2}
                value={draft.description}
                onChange={handleChange}
                className={`${editInputClass} resize-y`}
            />

            {fieldErrors.activityDate && (
                <p id="activityDate-error-inline" role="alert" className="text-sm text-[#8a2f1f]">
                    {fieldErrors.activityDate}
                </p>
            )}
            {error && (
                <p role="alert" className="text-sm text-[#8a2f1f]">
                    {error}
                </p>
            )}

            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="rounded-lg bg-[#6b4526] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#3b2d1a] disabled:opacity-50"
                >
                    {saving ? "Sparar..." : "Spara"}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={saving}
                    className="rounded-lg border border-[#c9b28a] px-3 py-1.5 text-sm font-medium text-[#3b2d1a] hover:border-[#a9771f] disabled:opacity-50"
                >
                    Avbryt
                </button>
            </div>
        </div>
    );
}

export function ActivityList({
    activities,
    destinations,
    tripStartDate,
    tripEndDate,
    onUpdate,
    onDelete,
}: ActivityListProps) {
    const [editingId, setEditingId] = useState<number | null>(null);

    if (activities.length === 0) {
        return (
            <p className="rounded-xl border border-dashed border-[#c9b28a] px-4 py-6 text-center text-sm text-[#77613f]">
                Inga aktiviteter tillagda ännu.
            </p>
        );
    }

    const sorted = [...activities].sort((a, b) =>
        sortKey(a).localeCompare(sortKey(b)),
    );
    const byDate = groupByDate(sorted);

    const destinationLabelFor = (id: number) =>
        destinations.find((destination) => destination.id === id)?.label ?? "";

    const handleSave = async (id: number, data: UpdateActivityRequest) => {
        await onUpdate(id, data);
        setEditingId(null);
    };

    return (
        <div className="flex flex-col gap-3">
            {[...byDate.entries()].map(([dateKey, items]) => (
                <section
                    key={dateKey}
                    className="rounded-xl border border-[#d8c49e] bg-[#f7ecd6] px-4 py-3 sm:px-5"
                >
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold uppercase tracking-wide text-[#77613f]">
                            {dateKey === undatedKey
                                ? "Utan datum"
                                : formatDate(dateKey)}
                        </h3>
                        <span className="text-xs text-[#c9b28a]">
                            {items.length}{" "}
                            {items.length === 1 ? "aktivitet" : "aktiviteter"}
                        </span>
                    </div>

                    <ul className="flex flex-col divide-y divide-[#d8c49e]">
                        {items.map((activity) =>
                            editingId === activity.id ? (
                                <li key={activity.id} className={rowClass}>
                                    <ActivityEditForm
                                        activity={activity}
                                        tripStartDate={tripStartDate}
                                        tripEndDate={tripEndDate}
                                        onSave={(data) =>
                                            handleSave(activity.id, data)
                                        }
                                        onCancel={() => setEditingId(null)}
                                    />
                                </li>
                            ) : (
                                <ActivityRow
                                    key={activity.id}
                                    activity={activity}
                                    destinationLabel={destinationLabelFor(
                                        activity.tripDestinationId,
                                    )}
                                    onEdit={() =>
                                        setEditingId(activity.id)
                                    }
                                    onDelete={onDelete}
                                />
                            ),
                        )}
                    </ul>
                </section>
            ))}
        </div>
    );
}
