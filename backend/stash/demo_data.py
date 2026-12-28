# Adapted from DevStash by Brad Traversy, MIT License.
"""The demo content that `manage.py seed_demo` creates.

Only that command and its tests read it.

Types are given by system type name; the command looks them up.
"""

from typing import TypedDict


class DemoUser(TypedDict):
    email: str
    first_name: str
    last_name: str


class DemoCollection(TypedDict):
    name: str
    description: str
    default_type: str | None
    is_favorite: bool


class DemoItem(TypedDict):
    title: str
    type: str  # a system type name; links get content type URL, the rest TEXT
    collection: str  # a DEMO_COLLECTIONS name
    description: str
    content: str  # for text types
    url: str  # for links
    language: str
    tags: list[str]
    is_pinned: bool
    is_favorite: bool


# example.com is reserved for examples, so this is never a real address.
DEMO_USER: DemoUser = {
    "email": "demo@example.com",
    "first_name": "Demo",
    "last_name": "User",
}

DEMO_COLLECTIONS: list[DemoCollection] = [
    {
        "name": "React Patterns",
        "description": "Reusable React patterns and hooks",
        "default_type": "snippet",
        "is_favorite": True,
    },
    {
        "name": "AI Workflows",
        "description": "AI prompts and workflow automations",
        "default_type": "prompt",
        "is_favorite": True,
    },
    {
        "name": "DevOps",
        "description": "Infrastructure and deployment resources",
        "default_type": None,
        "is_favorite": False,
    },
    # DevStash's seed groups items under the next two names but never creates them.
    {
        "name": "Terminal Commands",
        "description": "Handy shell, git and npm commands",
        "default_type": "command",
        "is_favorite": False,
    },
    {
        "name": "Design Resources",
        "description": "UI libraries, docs and icons",
        "default_type": "link",
        "is_favorite": False,
    },
]

# Titles, descriptions, content, languages and URLs are DevStash's, unchanged.
DEMO_ITEMS: list[DemoItem] = [
    # --- React Patterns ---
    {
        "title": "useDebounce Hook",
        "type": "snippet",
        "collection": "React Patterns",
        "description": "A custom hook that debounces a value by a specified delay. Useful for search inputs and API calls.",
        "content": """import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}""",
        "url": "",
        "language": "typescript",
        "tags": ["react", "hooks"],
        "is_pinned": True,
        "is_favorite": False,
    },
    {
        "title": "useLocalStorage Hook",
        "type": "snippet",
        "collection": "React Patterns",
        "description": "Persist state to localStorage with SSR support.",
        "content": """import { useState, useEffect } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;

    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value: T) => {
    try {
      setStoredValue(value);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
}""",
        "url": "",
        "language": "typescript",
        "tags": ["react", "hooks"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Compound Component Pattern",
        "type": "snippet",
        "collection": "React Patterns",
        "description": "Flexible compound component pattern with context for building accessible UI components.",
        "content": """import { createContext, useContext, useState, ReactNode } from 'react';

interface AccordionContextType {
  openItems: string[];
  toggle: (id: string) => void;
}

const AccordionContext = createContext<AccordionContextType | null>(null);

function useAccordion() {
  const context = useContext(AccordionContext);
  if (!context) throw new Error('useAccordion must be used within Accordion');
  return context;
}

interface AccordionProps {
  children: ReactNode;
  multiple?: boolean;
}

export function Accordion({ children, multiple = false }: AccordionProps) {
  const [openItems, setOpenItems] = useState<string[]>([]);

  const toggle = (id: string) => {
    setOpenItems((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      return multiple ? [...prev, id] : [id];
    });
  };

  return (
    <AccordionContext.Provider value={{ openItems, toggle }}>
      <div className="accordion">{children}</div>
    </AccordionContext.Provider>
  );
}

interface AccordionItemProps {
  id: string;
  title: string;
  children: ReactNode;
}

Accordion.Item = function AccordionItem({ id, title, children }: AccordionItemProps) {
  const { openItems, toggle } = useAccordion();
  const isOpen = openItems.includes(id);

  return (
    <div className="accordion-item">
      <button onClick={() => toggle(id)}>{title}</button>
      {isOpen && <div className="accordion-content">{children}</div>}
    </div>
  );
};""",
        "url": "",
        "language": "typescript",
        "tags": ["react", "patterns"],
        "is_pinned": False,
        "is_favorite": False,
    },
    # --- AI Workflows ---
    {
        "title": "Code Review Assistant",
        "type": "prompt",
        "collection": "AI Workflows",
        "description": "Comprehensive code review prompt for catching issues and improving code quality.",
        "content": """You are a senior software engineer performing a code review. Analyze the provided code and give feedback on:

1. **Code Quality**: Is the code clean, readable, and well-organized?
2. **Best Practices**: Does it follow language/framework conventions?
3. **Performance**: Are there any potential performance issues?
4. **Security**: Are there any security vulnerabilities?
5. **Testing**: Is the code testable? What tests would you recommend?

Format your response with specific line references and actionable suggestions. Be constructive and explain the reasoning behind each suggestion.

Code to review:
```
{{code}}
```""",
        "url": "",
        "language": "",
        "tags": ["ai", "code-review"],
        "is_pinned": False,
        "is_favorite": True,
    },
    {
        "title": "Documentation Generator",
        "type": "prompt",
        "collection": "AI Workflows",
        "description": "Generate JSDoc and markdown documentation from code.",
        "content": """Generate comprehensive documentation for the following code. Include:

1. **Overview**: Brief description of what this code does
2. **Parameters/Props**: Document all inputs with types and descriptions
3. **Return Value**: What the function/component returns
4. **Usage Examples**: 2-3 practical examples showing how to use this
5. **Edge Cases**: Important edge cases or limitations to be aware of

Use JSDoc format for functions and markdown for components.

Code to document:
```
{{code}}
```""",
        "url": "",
        "language": "",
        "tags": ["ai", "docs"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Refactoring Assistant",
        "type": "prompt",
        "collection": "AI Workflows",
        "description": "Get actionable refactoring suggestions with before/after examples.",
        "content": """Analyze the following code and suggest refactoring improvements. Focus on:

1. **DRY Principle**: Identify repeated code that can be extracted
2. **Single Responsibility**: Functions/components doing too much
3. **Naming**: Variables, functions, or components with unclear names
4. **Complexity**: Simplify nested conditionals or complex logic
5. **Modern Patterns**: Suggest modern language features or patterns

For each suggestion:
- Show the original code
- Show the refactored version
- Explain the benefit

Code to refactor:
```
{{code}}
```""",
        "url": "",
        "language": "",
        "tags": ["ai", "refactoring"],
        "is_pinned": False,
        "is_favorite": False,
    },
    # --- DevOps ---
    {
        "title": "Docker Compose - Node.js + PostgreSQL",
        "type": "snippet",
        "collection": "DevOps",
        "description": "Production-ready Docker Compose setup for Node.js applications with PostgreSQL.",
        "content": """version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/myapp
      - NODE_ENV=development
    volumes:
      - .:/app
      - /app/node_modules
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:16-alpine
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=postgres
      - POSTGRES_DB=myapp
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:""",
        "url": "",
        "language": "yaml",
        "tags": ["docker", "postgres"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Deploy to Production",
        "type": "command",
        "collection": "DevOps",
        "description": "Quick deployment script: pull latest changes, install deps, build, and restart PM2 processes.",
        "content": "git pull origin main && npm ci && npm run build && pm2 restart all",
        "url": "",
        "language": "",
        "tags": ["deploy", "git"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Docker Documentation",
        "type": "link",
        "collection": "DevOps",
        "description": "Official Docker documentation - containers, images, compose, and more.",
        "content": "",
        "url": "https://docs.docker.com/",
        "language": "",
        "tags": ["docker", "docs"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "GitHub Actions Documentation",
        "type": "link",
        "collection": "DevOps",
        "description": "CI/CD workflows with GitHub Actions - automate builds, tests, and deployments.",
        "content": "",
        "url": "https://docs.github.com/en/actions",
        "language": "",
        "tags": ["ci", "docs"],
        "is_pinned": False,
        "is_favorite": False,
    },
    # --- Terminal Commands ---
    {
        "title": "Git Undo Last Commit (Keep Changes)",
        "type": "command",
        "collection": "Terminal Commands",
        "description": "Undo the last commit but keep all changes staged. Perfect for fixing commit messages or adding forgotten files.",
        "content": "git reset --soft HEAD~1",
        "url": "",
        "language": "",
        "tags": ["git"],
        "is_pinned": True,
        "is_favorite": False,
    },
    {
        "title": "Docker Cleanup",
        "type": "command",
        "collection": "Terminal Commands",
        "description": "Remove all unused Docker resources: stopped containers, unused networks, dangling images, and volumes.",
        "content": "docker system prune -af --volumes",
        "url": "",
        "language": "",
        "tags": ["docker"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Kill Process on Port",
        "type": "command",
        "collection": "Terminal Commands",
        "description": "Find and kill any process running on port 3000. Change the port number as needed.",
        "content": "lsof -ti:3000 | xargs kill -9",
        "url": "",
        "language": "",
        "tags": ["shell"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Check Outdated Packages",
        "type": "command",
        "collection": "Terminal Commands",
        "description": "List all outdated npm packages with current, wanted, and latest versions plus package type.",
        "content": "npm outdated --long",
        "url": "",
        "language": "",
        "tags": ["npm"],
        "is_pinned": False,
        "is_favorite": False,
    },
    # --- Design Resources ---
    {
        "title": "Tailwind CSS Documentation",
        "type": "link",
        "collection": "Design Resources",
        "description": "Official Tailwind CSS docs - utility classes, configuration, and best practices.",
        "content": "",
        "url": "https://tailwindcss.com/docs",
        "language": "",
        "tags": ["css", "docs"],
        "is_pinned": False,
        "is_favorite": True,
    },
    {
        "title": "shadcn/ui Components",
        "type": "link",
        "collection": "Design Resources",
        "description": "Beautiful, accessible components built with Radix UI and Tailwind CSS.",
        "content": "",
        "url": "https://ui.shadcn.com/",
        "language": "",
        "tags": ["ui", "react"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Radix UI Primitives",
        "type": "link",
        "collection": "Design Resources",
        "description": "Unstyled, accessible UI primitives for building design systems.",
        "content": "",
        "url": "https://www.radix-ui.com/primitives",
        "language": "",
        "tags": ["ui", "react"],
        "is_pinned": False,
        "is_favorite": False,
    },
    {
        "title": "Lucide Icons",
        "type": "link",
        "collection": "Design Resources",
        "description": "Beautiful, consistent open-source icons. Fork of Feather Icons with more icons.",
        "content": "",
        "url": "https://lucide.dev/icons/",
        "language": "",
        "tags": ["icons"],
        "is_pinned": False,
        "is_favorite": False,
    },
]
