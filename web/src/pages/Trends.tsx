import { Link } from "react-router-dom";
import { EmptyState } from "../components/PageState";

export default function Trends() {
  return (
    <EmptyState
      title="Trends"
      message="Trends across a runner’s saved runs will show here once runs can be saved. For now, open the run review to look at a single run."
      action={
        <Link className="btn btn-primary" to="/">
          Open run review
        </Link>
      }
    />
  );
}
