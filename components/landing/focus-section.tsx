import SplitFeature from "./split-feature";
import FocusDemo from "./focus-demo";

export default function FocusSection() {
    return (
        <SplitFeature
            id="focus"
            // Two lines, or one on centred layouts when this and the Break heading both fit on one (FeatureTitleFit);
            // "Co-Working" never splits at its hyphen
            title={
                <>
                    <span className="ft-line whitespace-nowrap">Your Co-Working</span> <span className="ft-line">Space</span>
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
