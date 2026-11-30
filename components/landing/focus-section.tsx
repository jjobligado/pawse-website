import SplitFeature from "./split-feature";
import FocusDemo from "./focus-demo";

export default function FocusSection() {
    return (
        <SplitFeature
            id="focus"
            titleLines={["Your Quiet", "Co-Working Space"]}
            media={<FocusDemo />}
        >
            No harsh alarms. No clutter. While your timer counts down, your companion
            settles into a calm routine: reading, napping, or kneading a blanket. Just
            quiet, steady focus.
        </SplitFeature>
    );
}
