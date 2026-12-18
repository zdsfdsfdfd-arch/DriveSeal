import { Policy } from "@/components/Policy";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Terms of Use",
  description: "How to use DriveSeal’s online estimate tool and what happens before a job is booked.",
};
export default function Terms() {
  return (
    <Policy
      path="/terms"
      intro="Use this site to explore driveway sealing services in Washington’s Tri-Cities and ask DriveSeal to review your project."
    >
      <h2>Estimates and availability</h2>
      <p>
        We check coverage by ZIP code. A match is a starting point. The team will confirm whether we can serve
        your address. If you know your measurements, enter them in feet or square feet. Any price range shown
        is in US dollars and depends on the details you provide and the rates in effect at the time.
      </p>
      <p>
        Surface condition, repairs and actual dimensions can affect the final price. If you don’t know the
        size, you can ask for a manual review. We don’t calculate area from a photo alone.
      </p>
      <h2>What sending the form means</h2>
      <p>
        You’re asking us to contact you about this driveway using the method you select. Your request number
        confirms that we received your information. There’s no payment or appointment at this step. We’ll
        agree on the scope, price and schedule with you before work begins.
      </p>
      <h2>Photos and examples</h2>
      <p>
        Send only photos you have permission to share. We use them to review your request. Permission to
        publish photos is a separate decision. See our <a href="/privacy#photos">photo handling details</a>.
      </p>
      <p>
        The comparison tool shows an illustration or a specific past project. The finish on your own driveway
        can vary with the surface and its condition.
      </p>
      <h2>Using the site</h2>
      <p>
        Use accurate details and a contact method you control. Please don’t submit spam, upload unrelated
        files, interfere with the site or try to access another person’s requests or photos.
      </p>
    </Policy>
  );
}
