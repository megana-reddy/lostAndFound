import PageHeader from '../components/common/PageHeader';
import ItemReportForm from '../components/items/ItemReportForm';

export default function ReportLostPage() {
  return (
    <article className="space-y-8">
      <PageHeader
        eyebrow="Lost Item Intake"
        title="Report a Lost Item"
        subtitle="Provide accurate details about when and where you lost your item so finders and upcoming Detective features can identify it."
      />

      <ItemReportForm type="lost" mode="create" />
    </article>
  );
}
