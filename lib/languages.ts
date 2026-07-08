export interface LanguageMeta {
  id: string;
  label: string;
  monacoId: string;
  judge0Id: number;
  fileName: string;
  sampleCode: string;
}

export const AUTO_DETECT = "auto";

export const LANGUAGES: LanguageMeta[] = [
  {
    id: "python",
    label: "Python",
    monacoId: "python",
    judge0Id: 109,
    fileName: "main.py",
    sampleCode: 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("CodeMorph"))\n',
  },
  {
    id: "java",
    label: "Java",
    monacoId: "java",
    judge0Id: 91,
    fileName: "Main.java",
    sampleCode:
      'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, CodeMorph!");\n    }\n}\n',
  },
  {
    id: "javascript",
    label: "JavaScript",
    monacoId: "javascript",
    judge0Id: 102,
    fileName: "main.js",
    sampleCode: 'console.log("Hello, CodeMorph!");\n',
  },
  {
    id: "typescript",
    label: "TypeScript",
    monacoId: "typescript",
    judge0Id: 101,
    fileName: "main.ts",
    sampleCode: 'const greet = (name: string): string => `Hello, ${name}!`;\nconsole.log(greet("CodeMorph"));\n',
  },
  {
    id: "c",
    label: "C",
    monacoId: "c",
    judge0Id: 103,
    fileName: "main.c",
    sampleCode: '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, CodeMorph!\\n");\n    return 0;\n}\n',
  },
  {
    id: "cpp",
    label: "C++",
    monacoId: "cpp",
    judge0Id: 105,
    fileName: "main.cpp",
    sampleCode:
      '#include <iostream>\n\nint main() {\n    std::cout << "Hello, CodeMorph!" << std::endl;\n    return 0;\n}\n',
  },
  {
    id: "csharp",
    label: "C#",
    monacoId: "csharp",
    judge0Id: 51,
    fileName: "main.cs",
    sampleCode:
      'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, CodeMorph!");\n    }\n}\n',
  },
  {
    id: "rust",
    label: "Rust",
    monacoId: "rust",
    judge0Id: 108,
    fileName: "main.rs",
    sampleCode: 'fn main() {\n    println!("Hello, CodeMorph!");\n}\n',
  },
  {
    id: "go",
    label: "Go",
    monacoId: "go",
    judge0Id: 107,
    fileName: "main.go",
    sampleCode: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, CodeMorph!")\n}\n',
  },
  {
    id: "swift",
    label: "Swift",
    monacoId: "swift",
    judge0Id: 83,
    fileName: "main.swift",
    sampleCode: 'print("Hello, CodeMorph!")\n',
  },
  {
    id: "dart",
    label: "Dart",
    monacoId: "dart",
    judge0Id: 90,
    fileName: "main.dart",
    sampleCode: "void main() {\n  print('Hello, CodeMorph!');\n}\n",
  },
  {
    id: "php",
    label: "PHP",
    monacoId: "php",
    judge0Id: 98,
    fileName: "main.php",
    sampleCode: '<?php\necho "Hello, CodeMorph!\\n";\n',
  },
  {
    id: "ruby",
    label: "Ruby",
    monacoId: "ruby",
    judge0Id: 72,
    fileName: "main.rb",
    sampleCode: 'puts "Hello, CodeMorph!"\n',
  },
  {
    id: "r",
    label: "R",
    monacoId: "r",
    judge0Id: 99,
    fileName: "main.r",
    sampleCode: 'cat("Hello, CodeMorph!\\n")\n',
  },
  {
    id: "scala",
    label: "Scala",
    monacoId: "scala",
    judge0Id: 112,
    fileName: "main.scala",
    sampleCode: 'object Main extends App {\n  println("Hello, CodeMorph!")\n}\n',
  },
  {
    id: "lua",
    label: "Lua",
    monacoId: "lua",
    judge0Id: 64,
    fileName: "main.lua",
    sampleCode: 'print("Hello, CodeMorph!")\n',
  },
  {
    id: "perl",
    label: "Perl",
    monacoId: "perl",
    judge0Id: 85,
    fileName: "main.pl",
    sampleCode: 'print "Hello, CodeMorph!\\n";\n',
  },
  {
    id: "bash",
    label: "Bash",
    monacoId: "shell",
    judge0Id: 46,
    fileName: "main.sh",
    sampleCode: 'echo "Hello, CodeMorph!"\n',
  },
  {
    id: "sql",
    label: "SQL",
    monacoId: "sql",
    judge0Id: 82,
    fileName: "main.sql",
    sampleCode: "SELECT 'Hello, CodeMorph!' AS greeting;\n",
  },
];

export function findLanguage(id: string): LanguageMeta | undefined {
  return LANGUAGES.find((l) => l.id === id);
}

export function languageLabel(id: string): string {
  if (id === AUTO_DETECT) return "Auto Detect";
  return findLanguage(id)?.label ?? id;
}

// Languages with a locally-installed toolchain that supports live/interactive stdin via
// server/live-run-server.mjs. Keep this in sync with SUPPORTED_LANGUAGES in that file.
export const LIVE_RUN_LANGUAGES = new Set(["python", "java"]);
