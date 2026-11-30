import SplitFeature from "./split-feature";
import FocusDemo from "./focus-demo";

export default function FocusSection() {
    return (
        <SplitFeature
            id="focus"
            // Two lines on every screen, like the Break heading; "Co-Working" never splits at its hyphen
            title={
                <>
                    <span className="block whitespace-nowrap">Your Co-Working</span>
                    <span className="block">Space</span>
                </>
            }
            media={<FocusDemo />}
        >
            Shrink PAWSE down to just your cat or just the timer and tuck it in a
            corner of your screen. Your companion reads, naps, or kneads a blanket
            while you work, and stays out of your way until the session ends.
        </SplitFeature>
    );
}
