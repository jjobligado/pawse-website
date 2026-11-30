import SplitFeature from "./split-feature";
import FocusDemo from "./focus-demo";

export default function FocusSection() {
    return (
        <SplitFeature
            id="focus"
            // Two lines on every screen, like the Break heading; "Co-Working" never splits at its hyphen
            title={
                <>
                    <span className="block">Your</span>
                    <span className="block whitespace-nowrap">Co-Working Space</span>
                </>
            }
            media={<FocusDemo />}
        >
            No harsh alarms. No clutter. While your timer counts down, your companion
            settles into a calm routine: reading, napping, or kneading a blanket. Just
            quiet, steady focus.
        </SplitFeature>
    );
}
