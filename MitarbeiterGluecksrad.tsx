import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import LuckyWheel from "@/components/mitarbeiter/LuckyWheel";

const MitarbeiterGluecksrad = () => {
  return (
    <MitarbeiterLayout
      title="Glücksrad"
      subtitle="Drehen Sie jede Woche am Rad und gewinnen Sie Bonus-Guthaben!"
    >
      <LuckyWheel />
    </MitarbeiterLayout>
  );
};

export default MitarbeiterGluecksrad;
