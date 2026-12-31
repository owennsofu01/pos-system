import { useState } from "react";
import { adminService } from "../../services/admin.service";
import { useLoad } from "../../hooks/useLoad";
import { toast } from "../../store/toastStore";
import { errorText } from "../../utils/errorText";
import { formatDay } from "../../utils/format";
import { Panel } from "../ui/Panel";
import { Table } from "../ui/Table";
import { Button } from "../ui/Button";
import { EmptyState, ErrorState, LoadingRows } from "../ui/States";
import { BackupReason } from "../../types/domain";
import { Notice } from "../ui/Notice";

const REASONS: Record<BackupReason, string> = { daily: "Daily", manual: "Made by hand", update: "Before an update", restore: "Before a restore" };
const size = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

export function BackupsPanel() {
  const { data, setData, error, reload } = useLoad(adminService.backups);
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  async function backUp() {
    setBusy(true);
    try { setData(await adminService.createBackup()); toast.success("Backup made."); }
    catch (err) { toast.error(errorText(err)); reload(); }
    finally { setBusy(false); }
  }

  const files = data?.files ?? [];
  return (
    <Panel heading="Backups" className="xl:col-span-2" action={<Button onClick={backUp} loading={busy}>Back up now</Button>}>
      {!data ? (error ? <ErrorState message={error} onRetry={reload} /> : <LoadingRows rows={3} />) : <>
        <div className="px-4 sm:px-5 pb-3 text-sm text-muted">
          <p>Everything is backed up once a day while the system is running. The last 30 daily backups are kept.</p>
          <p className="mt-1">Saved in <span className="break-all">{data.folder}</span>. Download one now and then to a flash drive or online storage, in case this computer is lost. Backups hold customer details, so keep them private.</p>
          {data.lastError && <Notice className="mt-2">The last backup failed: {data.lastError}</Notice>}
        </div>
        {files.length === 0 ? <EmptyState title="No backups yet" /> : (
          <Table stack>
            <thead><tr><th>Made</th><th>Kind</th><th className="!text-right">Size</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {(showAll ? files : files.slice(0, 5)).map(f => (
                <tr key={f.name}>
                  <td className="font-medium whitespace-nowrap">{formatDay(f.at)}, {f.at.slice(11, 16)}</td>
                  <td data-label="Kind">{REASONS[f.reason]}</td>
                  <td data-label="Size" className="md:text-right text-muted">{size(f.bytes)}</td>
                  <td className="row-actions text-right"><Button variant="ghost" aria-label={`Download the backup from ${formatDay(f.at)}, ${f.at.slice(11, 16)}`} onClick={() => adminService.downloadBackup(f.name).catch(err => toast.error(errorText(err)))}>Download</Button></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {files.length > 5 && <div className="px-4 sm:px-5 py-2 border-t border-divider"><Button variant="ghost" onClick={() => setShowAll(v => !v)}>{showAll ? "Show fewer" : `Show all ${files.length}`}</Button></div>}
      </>}
    </Panel>
  );
}
