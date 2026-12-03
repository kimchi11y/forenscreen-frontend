import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Info, Loader2, ScanSearch, ShieldCheck } from "lucide-react";

import { forensicsAPI } from "@/api/forensics";
import EvidenceFrame from "@/components/evidence-frame";
import VerdictBanner from "@/components/verdict-banner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RegistrationConfirmDialog } from "@/pages/assets";
import { useAuth } from "@/lib/auth";
import { collectDevice, requestLocation } from "@/lib/client-metadata";
import { verdict } from "@/lib/verdict";

const SHARE_CACHE = "forenscreen-share";
const SHARED_FILE = "/shared-file";

/** The picture the service worker (public/sw.js) kept from the Share menu. */
async function readSharedFile() {
  if (typeof caches === "undefined") return null;
  const cache = await caches.open(SHARE_CACHE);
  const response = await cache.match(SHARED_FILE);
  if (!response) return null;
  const blob = await response.blob();
  const name = decodeURIComponent(response.headers.get("X-File-Name") || "shared-image");
  return new File([blob], name, { type: blob.type });
}

async function forgetSharedFile() {
  if (typeof caches === "undefined") return;
  const cache = await caches.open(SHARE_CACHE);
  await cache.delete(SHARED_FILE);
}

/**
 * Where a photo lands when it is shared to ForenScreen from the phone's Share
 * menu. Nothing is uploaded until the person taps Register or Check.
 */
export default function SharePage() {
  const { user, loading: authLoading } = useAuth();
  const [file, setFile] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null); // { title, text }
  const [similar, setSimilar] = useState(null); // detail text
  const [checked, setChecked] = useState(null); // upload result
  const [confirming, setConfirming] = useState(false);
  const [shareLocation, setShareLocation] = useState(false);
  const [location, setLocation] = useState(null);
  const [locationNote, setLocationNote] = useState("");

  useEffect(() => {
    let active = true;
    readSharedFile()
      .then((shared) => active && setFile(shared))
      .catch(() => {})
      .finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, []);

  const previewSrc = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => previewSrc && URL.revokeObjectURL(previewSrc), [previewSrc]);

  function resetLocation() {
    setShareLocation(false);
    setLocation(null);
    setLocationNote("");
  }

  async function handleShareLocation(on) {
    setLocationNote("");
    if (!on) return resetLocation();
    setShareLocation(true);
    setLocationNote("Asking your browser for your location…");
    try {
      setLocation(await requestLocation());
      setLocationNote("Your location will be saved with this registration.");
    } catch (err) {
      resetLocation();
      setLocationNote(err.message);
    }
  }

  async function register({ confirmSimilar = false } = {}) {
    setConfirming(false);
    setBusy(true);
    setError("");
    setNotice(null);
    setSimilar(null);
    try {
      const result = await forensicsAPI.uploadOriginalAsset(file, {
        confirmSimilar,
        clientMetadata: {
          device: collectDevice(),
          ...(shareLocation && location ? { location } : {}),
        },
      });
      if (result?.similar) {
        setSimilar(result.detail);
        return;
      }
      setNotice(
        result?.duplicate
          ? { title: "Already registered", text: "This exact image is already in your registry." }
          : { title: "Original registered", text: "You can post it now. Any later copy can be checked against it." },
      );
      await forgetSharedFile();
    } catch (err) {
      setError(err?.message || "We could not register that image. Please try again.");
    } finally {
      setBusy(false);
      resetLocation();
    }
  }

  async function check() {
    setBusy(true);
    setError("");
    setNotice(null);
    setSimilar(null);
    setChecked(null);
    try {
      const data = await forensicsAPI.uploadEvidence(file);
      const result = data?.files?.[0];
      if (!result) throw new Error("The check finished without a result.");
      setChecked(result);
    } catch (err) {
      setError(err?.message || "We could not check that image. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const matchedId = checked?.matched_asset?.original_asset_id;
  const status = checked?.verification_status;

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-5 px-5 py-10">
      <section className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Shared to ForenScreen</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Register it before you post it, or check whether it matches an original.
        </p>
      </section>

      {!loaded || authLoading ? (
        <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading…
        </p>
      ) : !file ? (
        <Alert>
          <Info className="size-4" />
          <AlertTitle>No image arrived</AlertTitle>
          <AlertDescription>
            Open a photo in your gallery, tap Share, and choose ForenScreen. You can also{" "}
            <Link to="/check" className="font-medium underline">check an image here</Link>.
          </AlertDescription>
        </Alert>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="truncate">{file.name}</CardTitle>
            <CardDescription>Nothing is uploaded until you tap a button below.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <EvidenceFrame src={previewSrc} alt={`Shared image: ${file.name}`} className="mx-auto w-full" />

            <div className="flex flex-wrap gap-2">
              <Button
                className="flex-1"
                disabled={busy || !user}
                onClick={() => {
                  resetLocation();
                  setConfirming(true);
                }}
              >
                <ShieldCheck className="size-4" /> Register
              </Button>
              <Button className="flex-1" variant="outline" disabled={busy} onClick={check}>
                <ScanSearch className="size-4" /> Check
              </Button>
            </div>

            {!user && (
              <p className="text-xs text-muted-foreground">
                <Link to="/login" className="font-medium text-primary underline">Sign in</Link> to
                register this image. You can still check it without an account.
              </p>
            )}

            {busy && (
              <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Working…
              </p>
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            {similar && (
              <Alert className="border-caution/45 bg-caution/15">
                <Info className="size-4" />
                <AlertTitle>A similar image is already registered</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>{similar}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => register({ confirmSimilar: true })}>
                      Register anyway
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setSimilar(null)}>
                      Cancel
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {notice && (
              <Alert className="border-primary/35 bg-primary/10 text-primary">
                <CheckCircle2 className="size-4" />
                <AlertTitle>{notice.title}</AlertTitle>
                <AlertDescription className="text-primary/90">{notice.text}</AlertDescription>
              </Alert>
            )}

            {checked && (
              <div className="flex flex-col gap-3">
                <VerdictBanner
                  status={status}
                  ownsOriginal={false}
                  description={verdict(status, { ownsOriginal: false }).explanation}
                />
                {matchedId && (
                  <figure className="flex flex-col gap-2">
                    <figcaption className="text-xs text-muted-foreground">The registered original</figcaption>
                    <EvidenceFrame
                      src={forensicsAPI.originalPreviewUrl(matchedId)}
                      alt="The registered original"
                    />
                  </figure>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <RegistrationConfirmDialog
        file={confirming ? file : null}
        shareLocation={shareLocation}
        locationNote={locationNote}
        onShareLocation={handleShareLocation}
        onConfirm={() => register()}
        onCancel={() => {
          setConfirming(false);
          resetLocation();
        }}
      />
    </div>
  );
}
