import "server-only";
import { connect } from "./client";
import { repository } from "./reports";

export function reportRepository() {
  return repository(connect(process.env));
}
