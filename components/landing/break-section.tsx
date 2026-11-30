import SplitFeature from "./split-feature";
import BreakDemo from "./break-demo";

export default function BreakSection() {
    return (
        <SplitFeature
            id="break"
            titleLines={["Time to Play", "and Recharge"]}
            media={<BreakDemo />}
            mediaFirst
        >
            When focus time is up, your companion wakes up ready to play. Click them
            to see their tricks, read what&apos;s on their mind, and give your brain a
            real break before the next session.
        </SplitFeature>
    );
}
