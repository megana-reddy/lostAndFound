import PageHeader from '../components/common/PageHeader';
import ItemReportForm from '../components/items/ItemReportForm';

export default function ReportFoundPage() {
  return (
    <article className="space-y-8">
      <PageHeader
        eyebrow="Found Item Intake"
        title="Report a Found Item"
        subtitle="Log an item you found with its location, date, and description so the rightful owner can locate it."
      />

      <ItemReportForm type="found" mode="create" />
    </article>
  );
}
