import { Route, Routes } from "react-router-dom";
import ReportPage from "./pages/report";
import Home from "./pages/home";
import DetailInfo from "./pages/detailInfo";
import { I18nProvider, LanguageProvider } from "./i18n";

function App() {
  return (
    <LanguageProvider>
      <I18nProvider>
        <Routes>
          <Route path="/" element={<Home />}>
            <Route path="detail/:reportId" element={<DetailInfo />} />
          </Route>
          <Route path="/report" element={<ReportPage />} />
        </Routes>
      </I18nProvider>
    </LanguageProvider>
  );
}

export default App;
