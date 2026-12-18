import { Policy } from "@/components/Policy";
import { CookieSettings } from "@/components/Cookies";
import { consentDays, surfaceDays, consentName, surfaceName } from "@/lib/preferences";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Cookie Policy",
  description:
    "See what DriveSeal saves in your browser, how long each cookie lasts and how to change your settings.",
};
export default function Cookies() {
  return (
    <Policy
      path="/cookies"
      intro="Cookies are small pieces of text kept in your browser. DriveSeal uses them for photo uploads, owner sign-in and the choices you make here."
    >
      <div className="policyChoice">
        <CookieSettings />
      </div>
      <h2>Essential cookies</h2>
      <p>We set each of these only when you use the matching feature.</p>
      <dl className="cookieList">
        <dt>
          Cookie choice <code>{consentName}</code>
        </dt>
        <dd>
          Records whether you chose essential cookies only or also allowed preferences. It lasts {consentDays}{" "}
          days from your last decision.
        </dd>
        <dt>
          Private uploads <code>ds_upload</code>
        </dt>
        <dd>
          Connects temporary photos to the browser that uploaded them. The cookie contains a random identifier
          and expires after 24 hours.
        </dd>
        <dt>
          Owner sign-in <code>ds_owner</code>
        </dt>
        <dd>
          Created only when the owner signs in. It lasts until sign-out or the sign-in token expires,
          whichever comes first.
        </dd>
      </dl>
      <h2>Optional preference</h2>
      <dl className="cookieList">
        <dt>
          Driveway surface <code>{surfaceName}</code>
        </dt>
        <dd>
          With your permission, selecting asphalt or concrete on the home page saves that choice for{" "}
          {surfaceDays} days. The same option will be selected next time you visit. This cookie stores only
          the material.
        </dd>
      </dl>
      <h2>Changing your mind</h2>
      <p>
        Open Cookie settings at the bottom of any public page and choose “Essential only” to remove the saved
        surface from this browser. You can still get an estimate and upload photos.
      </p>
      <p>
        Your choice applies to this browser on this device. Clearing site cookies resets your choice and can
        interrupt an unfinished upload or sign you out. It won’t delete a submitted request. See our{" "}
        <a href="/privacy">Privacy Policy</a> for details.
      </p>
    </Policy>
  );
}
