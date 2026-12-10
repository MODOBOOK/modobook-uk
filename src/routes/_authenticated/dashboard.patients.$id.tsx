import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getClient, upsertClient } from "@/lib/clients.functions";
import { getMyProfile } from "@/lib/profiles.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  Activity, Camera, FileText, AlertTriangle, Loader2, ClipboardList,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useDemoGuard } from "@/hooks/use-demo-mode";

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

export const Route = createFileRoute("/_authenticated/dashboard/patients/$id")({
  ssr: false,
  component: PatientRecordShell,
});

const TABS: Array<{ to: any; label: string; icon: any; exact?: boolean; matchIndex?: boolean }> = [
  { to: "/dashboard/patients/$id/details", label: "Overview", icon: FileText, matchIndex: true },
  { to: "/dashboard/patients/$id/clinical", label: "Notes & Forms", icon: ClipboardList },
  { to: "/dashboard/patients/$id/timeline", label: "Appointments", icon: Activity },
  { to: "/dashboard/patients/$id/photos", label: "Photos & Docs", icon: Camera },
];

function initials(name: string) {
  return (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]?.toUpperCase() ?? "").join("") || "?";
}

function PatientRecordShell() {
  const { id } = Route.useParams();
  const path = useRouterState({ select: s => s.location.pathname });
  const get = useServerFn(getClient);
  const save = useServerFn(upsertClient);
  const getProfile = useServerFn(getMyProfile);
  const demo = useDemoGuard();
  const [client, setClient] = useState<any>(null);
  const [profileId, setProfileId] = useState<string>("");
  const avatarRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    get({ data: { id } }).then(setClient).catch(() => {});
    getProfile().then((p: any) => {
      if (p && typeof p === "object" && "id" in p) setProfileId(p.id);
    }).catch(() => {});
  }, [id]);

  async function uploadAvatar(file: File) {
    if (demo.blocked()) return;
    if (!profileId || !client) return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const storagePath = `${profileId}/clients/${id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("clinic-assets").upload(storagePath, file, { upsert: true, contentType: file.type });
    if (error) { toast.error(error.message); return; }
    const { data } = await supabase.storage.from("clinic-assets").createSignedUrl(storagePath, TEN_YEARS);
    if (!data) return;
    await save({ data: { id, full_name: client.full_name, avatar_url: data.signedUrl } });
    toast.success("Photo updated");
    get({ data: { id } }).then(setClient).catch(() => {});
  }

  if (!client) {
    return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 pb-16">

      {/* Sticky patient header */}
      <div className="sticky top-0 z-20 -mx-2 rounded-none border-b bg-card/95 px-2 shadow-sm backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-0">
        <div className="flex items-center gap-3 p-2 sm:p-4">
          <button
            type="button"
            onClick={() => avatarRef.current?.click()}
            title="Change patient photo"
            className="group relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-xs font-semibold sm:h-11 sm:w-11 sm:text-sm"
          >
            {client.avatar_url ? <img src={client.avatar_url} alt="" className="h-full w-full object-cover" /> : initials(client.full_name)}
            <span className="absolute inset-0 grid place-items-center bg-black/60 text-[9px] font-bold leading-none text-white opacity-0 transition group-hover:opacity-100">
              PHOTO
            </span>
            <input
              ref={avatarRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) void uploadAvatar(f); e.target.value = ""; }}
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="truncate text-sm font-semibold sm:text-lg">{client.full_name}</h1>
              {client.has_allergies && (
                <Badge variant="destructive" className="gap-1 text-[10px]"><AlertTriangle className="h-3 w-3" />Allergy</Badge>
              )}
              {client.safeguarding_flag && (
                <Badge variant="destructive" className="gap-1 text-[10px]">Safeguarding</Badge>
              )}
              {client.archived && <Badge variant="secondary" className="text-[10px]">Inactive</Badge>}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-muted-foreground sm:text-xs">
              {[client.email, client.phone].filter(Boolean).join(" · ")}
            </div>
            {client.has_allergies && client.allergies && (
              <div className="mt-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
                <strong>Allergies:</strong> {client.allergies}
              </div>
            )}
          </div>
        </div>
        {/* Mobile tab strip lives inside the sticky header so it stays put */}
        <nav aria-label="Patient sections" className="border-t lg:hidden">
          <div className="grid grid-cols-4 gap-1 px-1 py-1.5">
            {TABS.map(t => {
              const target = t.to.replace("$id", id);
              const active = path === target || (t.matchIndex && path === `/dashboard/patients/${id}`);
              const Icon = t.icon;
              const LinkAny = Link as any;
              return (
                <LinkAny
                  key={t.to}
                  to={t.to}
                  params={{ id }}
                  aria-current={active ? "page" : undefined}
                  className={
                    "flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-2 text-[10px] font-medium transition sm:flex-row sm:gap-1.5 sm:text-xs " +
                    (active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </LinkAny>
              );
            })}
          </div>
        </nav>
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Left rail (desktop only) */}
        <nav aria-label="Patient sections" className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <div className="flex flex-col gap-1">
            {TABS.map(t => {
              const target = t.to.replace("$id", id);
              const active = path === target || (t.matchIndex && path === `/dashboard/patients/${id}`);
              const Icon = t.icon;
              const LinkAny = Link as any;
              return (
                <LinkAny
                  key={t.to}
                  to={t.to}
                  params={{ id }}
                  aria-current={active ? "page" : undefined}
                  className={
                    "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition " +
                    (active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </LinkAny>
              );
            })}
          </div>
        </nav>

        {/* Content */}
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
