import { Policy } from "@/components/Policy";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Privacy Policy",
  description:
    "How DriveSeal handles estimates, contact information, driveway photos and requests about your data.",
};
export default function Privacy() {
  return (
    <Policy
      path="/privacy"
      intro="We use the details you share to check service availability, estimate your project and follow up with you about the work."
    >
      <h2>Before you send a request</h2>
      <p>
        When you check a ZIP code or enter driveway details, the site sends them to our server to check
        coverage and calculate a price range. You can do this without giving us your name, phone number or
        email.
      </p>
      <h2 id="photos">Driveway photos</h2>
      <p>
        Choosing a file starts a private upload, even before you submit the form. We make a copy with the
        orientation corrected and the original metadata removed, including embedded GPS coordinates. Anything
        visible in the picture stays visible. Please keep people, license plates and house numbers out of the
        frame.
      </p>
      <p>
        You can remove a photo from your draft. Unattached files expire after 24 hours and are deleted by a
        scheduled cleanup. If you send your request, the selected photos, pins and notes become part of its
        private record. We ask for separate permission before using customer photos in our public portfolio.
      </p>
      <h2>When you send a request</h2>
      <p>
        We store your name, ZIP code, chosen contact method and the phone number or email address you give us.
        We also save your preferred time if supplied, driveway material, measurements or photos, and any price
        range shown.
      </p>
      <p>
        DriveSeal uses this record to review the job, contact you, confirm pricing and arrange a visit. We can
        add work notes, status changes, the agreed price and appointment details. Submitted records and their
        photos have no automatic deletion date. You can{" "}
        <a href="#contact">ask us to review or remove a record</a>.
      </p>
      <h2>Messages to the owner</h2>
      <p>
        The <a href="/contact">contact form</a> saves your email address, topic and message in a private inbox
        so the owner can respond. Messages stay there until the owner deletes them. We don’t add them to the
        estimate list.
      </p>
      <h2>Sign scans and website traffic</h2>
      <p>
        When you open a link from a DriveSeal sign, we count the visit for that batch of signs. If you start a
        request from that page, we attach the batch code to it. The count includes repeat visits.
      </p>
      <p>
        Our host receives technical details such as your IP address when you connect. To limit abuse, the site
        can use a protected value derived from the address to count requests in ten-minute intervals. See our{" "}
        <a href="/cookies">Cookie Policy</a> for browser settings.
      </p>
      <h2>Who receives your details</h2>
      <p>
        The DriveSeal owner can review submitted requests in a private dashboard. We use hosting services and
        Supabase to run the site and store records and photos. When email alerts are enabled, Resend delivers
        the request number and a link to the private dashboard. The alert excludes your contact details,
        photos and comments.
      </p>
      <p>
        The site has no advertising pixels or third-party analytics. Your estimate request does not sign you
        up for marketing.
      </p>
    </Policy>
  );
}
