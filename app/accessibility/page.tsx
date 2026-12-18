import { Policy } from "@/components/Policy";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Accessibility",
  description:
    "Keyboard navigation, reduced motion and ways to get a DriveSeal estimate without uploading a photo.",
};
export default function Accessibility() {
  return (
    <Policy
      path="/accessibility"
      intro="You can request an estimate without dragging a slider, placing photo pins or measuring the driveway."
    >
      <h2>Keyboard navigation</h2>
      <p>
        Use Tab or Shift + Tab to move between links and controls. A visible outline marks the current item.
        Press Enter to open a link or Space to activate a button. Use Page Up, Page Down, Home or End to move
        through the page.
      </p>
      <p>
        When the comparison slider has focus, use the arrow keys for small adjustments. The Before and After
        buttons show each view directly. Press Escape to close the navigation menu or cookie settings.
      </p>
      <h2>Motion and text size</h2>
      <p>
        Turn on reduced motion in your device settings to limit page animation. Use your browser’s zoom
        controls to enlarge text and images.
      </p>
      <h2>Another way to get an estimate</h2>
      <p>
        Open <a href="/estimate">Get My Estimate</a>, enter your ZIP code and select a material or “I’m not
        sure.” Choose “Have our team review it” on the details step. You can finish with just your contact
        details. If you do send photos, marking spots is optional.
      </p>
      <p>
        For information about the data you share, read the <a href="/privacy">Privacy Policy</a>.
      </p>
    </Policy>
  );
}
