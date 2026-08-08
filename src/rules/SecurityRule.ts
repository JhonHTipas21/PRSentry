import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";

export interface SecurityRule {
  id: string;
  name: string;
  description: string;
  severity: Finding["severity"];
  check(sourceFile: SourceFile): Finding[];
}
