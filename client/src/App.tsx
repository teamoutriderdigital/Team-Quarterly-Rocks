import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Dashboard from "./pages/Dashboard";
import Rocks from "./pages/Rocks";
import Timeline from "./pages/Timeline";
import AtRisk from "./pages/AtRisk";
import Reminders from "./pages/Reminders";
import Digest from "./pages/Digest";
import Manage from "./pages/Manage";
import AppLayout from "./components/AppLayout";
import { QuarterProvider } from "./contexts/QuarterContext";

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/rocks" component={Rocks} />
        <Route path="/timeline" component={Timeline} />
        <Route path="/at-risk" component={AtRisk} />
        <Route path="/reminders" component={Reminders} />
        <Route path="/digest" component={Digest} />
        <Route path="/manage" component={Manage} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <QuarterProvider>
            <Router />
          </QuarterProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
