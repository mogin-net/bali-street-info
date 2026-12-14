import { useLanguage } from "@/i18n";
import ReportLayout from "../../components/report/reportLayout";
import PageMetadata from "../../components/PageMetadata";

const Report = () => {
  const { t } = useLanguage();
  // Nantinya pengambilan data kategori dan data lainnya
  // dari Supabase dilakukan di halaman ini.

  return <>
    <PageMetadata title={t("Buat Laporan Jalan | Peta Penutupan Jalan Sanur")} description={t("Kirim laporan penutupan atau kondisi jalan di kawasan Sanur, Bali.")} robots="noindex,follow" />
    <ReportLayout />
  </>;
};

export default Report;
