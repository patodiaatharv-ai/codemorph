export interface LanguageMeta {
  id: string;
  label: string;
  monacoId: string;
  judge0Id: number;
  fileName: string;
  sampleCode: string;
  // Real compiler/runtime identity as reported by Judge0's own /languages list — shown in the
  // UI so it's obvious this is an actual toolchain (gcc/javac/rustc/...) and not an LLM guessing.
  compilerName: string;
  // Only gcc-based C/C++ actually respects -O0..-O3 via Judge0's compiler_options passthrough.
  supportsOptLevel?: boolean;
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
    compilerName: "Python 3.13.2",
  },
  {
    id: "java",
    label: "Java",
    monacoId: "java",
    judge0Id: 91,
    fileName: "Main.java",
    sampleCode:
      'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, CodeMorph!");\n    }\n}\n',
    compilerName: "Java (JDK 17.0.6)",
  },
  {
    id: "javascript",
    label: "JavaScript",
    monacoId: "javascript",
    judge0Id: 102,
    fileName: "main.js",
    sampleCode: 'console.log("Hello, CodeMorph!");\n',
    compilerName: "Node.js 22.08.0",
  },
  {
    id: "typescript",
    label: "TypeScript",
    monacoId: "typescript",
    judge0Id: 101,
    fileName: "main.ts",
    sampleCode: 'const greet = (name: string): string => `Hello, ${name}!`;\nconsole.log(greet("CodeMorph"));\n',
    compilerName: "TypeScript 5.6.2",
  },
  {
    id: "c",
    label: "C",
    monacoId: "c",
    judge0Id: 103,
    fileName: "main.c",
    sampleCode: '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, CodeMorph!\\n");\n    return 0;\n}\n',
    compilerName: "GCC 14.1.0",
    supportsOptLevel: true,
  },
  {
    id: "cpp",
    label: "C++",
    monacoId: "cpp",
    judge0Id: 105,
    fileName: "main.cpp",
    sampleCode:
      '#include <iostream>\n\nint main() {\n    std::cout << "Hello, CodeMorph!" << std::endl;\n    return 0;\n}\n',
    compilerName: "G++ 14.1.0",
    supportsOptLevel: true,
  },
  {
    id: "csharp",
    label: "C#",
    monacoId: "csharp",
    judge0Id: 51,
    fileName: "main.cs",
    sampleCode:
      'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, CodeMorph!");\n    }\n}\n',
    compilerName: "C# (Mono 6.6.0.161)",
  },
  {
    id: "rust",
    label: "Rust",
    monacoId: "rust",
    judge0Id: 108,
    fileName: "main.rs",
    sampleCode: 'fn main() {\n    println!("Hello, CodeMorph!");\n}\n',
    compilerName: "rustc 1.85.0",
  },
  {
    id: "go",
    label: "Go",
    monacoId: "go",
    judge0Id: 107,
    fileName: "main.go",
    sampleCode: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, CodeMorph!")\n}\n',
    compilerName: "Go 1.23.5",
  },
  {
    id: "swift",
    label: "Swift",
    monacoId: "swift",
    judge0Id: 83,
    fileName: "main.swift",
    sampleCode: 'print("Hello, CodeMorph!")\n',
    compilerName: "Swift 5.2.3",
  },
  {
    id: "dart",
    label: "Dart",
    monacoId: "dart",
    judge0Id: 90,
    fileName: "main.dart",
    sampleCode: "void main() {\n  print('Hello, CodeMorph!');\n}\n",
    compilerName: "Dart 2.19.2",
  },
  {
    id: "php",
    label: "PHP",
    monacoId: "php",
    judge0Id: 98,
    fileName: "main.php",
    sampleCode: '<?php\necho "Hello, CodeMorph!\\n";\n',
    compilerName: "PHP 8.3.11",
  },
  {
    id: "ruby",
    label: "Ruby",
    monacoId: "ruby",
    judge0Id: 72,
    fileName: "main.rb",
    sampleCode: 'puts "Hello, CodeMorph!"\n',
    compilerName: "Ruby 2.7.0",
  },
  {
    id: "r",
    label: "R",
    monacoId: "r",
    judge0Id: 99,
    fileName: "main.r",
    sampleCode: 'cat("Hello, CodeMorph!\\n")\n',
    compilerName: "R 4.4.1",
  },
  {
    id: "scala",
    label: "Scala",
    monacoId: "scala",
    judge0Id: 112,
    fileName: "main.scala",
    sampleCode: 'object Main extends App {\n  println("Hello, CodeMorph!")\n}\n',
    compilerName: "Scala 3.4.2",
  },
  {
    id: "lua",
    label: "Lua",
    monacoId: "lua",
    judge0Id: 64,
    fileName: "main.lua",
    sampleCode: 'print("Hello, CodeMorph!")\n',
    compilerName: "Lua 5.3.5",
  },
  {
    id: "perl",
    label: "Perl",
    monacoId: "perl",
    judge0Id: 85,
    fileName: "main.pl",
    sampleCode: 'print "Hello, CodeMorph!\\n";\n',
    compilerName: "Perl 5.28.1",
  },
  {
    id: "bash",
    label: "Bash",
    monacoId: "shell",
    judge0Id: 46,
    fileName: "main.sh",
    sampleCode: 'echo "Hello, CodeMorph!"\n',
    compilerName: "Bash 5.0.0",
  },
  {
    id: "sql",
    label: "SQL",
    monacoId: "sql",
    judge0Id: 82,
    fileName: "main.sql",
    sampleCode: "SELECT 'Hello, CodeMorph!' AS greeting;\n",
    compilerName: "SQLite 3.27.2",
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
