import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Finance from "./pages/Finance";
import Health from "./pages/Health";
import Education from "./pages/Education";
import Travel from "./pages/Travel";
import Appliance from "./pages/Appliance";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: "finance", Component: Finance },
      { path: "health", Component: Health },
      { path: "education", Component: Education },
      { path: "travel", Component: Travel },
      { path: "appliance", Component: Appliance },
    ],
  },
]);
