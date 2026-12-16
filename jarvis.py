import datetime
import re
import ast
import operator
import urllib.request
import urllib.parse
import json
import os
from openai import OpenAI

class Jarvis:

    def __init__(self):
        self.name = "JARVIS"
        self.version = "2.1"

    def calculate(self, command):
        try:
            expression = re.sub(
                r"[^0-9+\-*/().% ]", "", command
            ).strip()

            if not expression:
                return None

            tree = ast.parse(expression, mode="eval")

            allowed = {
                ast.Add: operator.add,
                ast.Sub: operator.sub,
                ast.Mult: operator.mul,
                ast.Div: operator.truediv,
                ast.Mod: operator.mod,
            }

            def evaluate(node):
                if isinstance(node, ast.Expression):
                    return evaluate(node.body)

                if isinstance(node, ast.Constant):
                    if isinstance(node.value, (int, float)):
                        return node.value
                    raise ValueError()

                if isinstance(node, ast.BinOp):
                    op = allowed.get(type(node.op))
                    if op is None:
                        raise ValueError()
                    return op(evaluate(node.left), evaluate(node.right))

                if isinstance(node, ast.UnaryOp):
                    if isinstance(node.op, ast.USub):
                        return -evaluate(node.operand)
                    if isinstance(node.op, ast.UAdd):
                        return evaluate(node.operand)

                raise ValueError()

            return evaluate(tree)

        except Exception:
            return None

    def web_search(self, query):
        try:
            language = (
                "hi" if re.search(r"[\u0900-\u097F]", query)
                else "en"
            )

            clean_query = query.strip().rstrip("?.!")
            prefixes = [
                "who is ", "what is ", "tell me about ",
                "search for ", "explain ", "kaun hai ",
                "kya hai ", "ke baare mein "
            ]

            lower_query = clean_query.lower()
            for prefix in prefixes:
                if lower_query.startswith(prefix):
                    clean_query = clean_query[len(prefix):].strip()
                    break

            base_url = f"https://{language}.wikipedia.org/w/api.php"

            def fetch(params):
                url = base_url + "?" + urllib.parse.urlencode(params)
                req = urllib.request.Request(
                    url,
                    headers={
                        "User-Agent": "JARVISAssistant/2.2 (personal project)"
                    }
                )
                with urllib.request.urlopen(req, timeout=20) as response:
                    return json.loads(response.read().decode("utf-8"))

            context_terms = {
                "tesla": "company electric cars",
                "apple": "technology company",
                "amazon": "technology company",
                "google": "technology company",
                "microsoft": "technology company",
            }

            context = context_terms.get(clean_query.lower())

            if context:
                search_data = fetch({
                    "action": "query",
                    "list": "search",
                    "srsearch": clean_query + " " + context,
                    "srlimit": 5,
                    "format": "json"
                })

                search_results = search_data.get("query", {}).get("search", [])
                preferred = next(
                    (item for item in search_results
                     if item.get("title", "").lower() in [
                         "tesla, inc.", "apple inc.",
                         "amazon (company)", "google",
                         "microsoft"
                     ]),
                    None
                )

                if preferred:
                    clean_query = preferred["title"]

            exact_data = fetch({
                "action": "query",
                "titles": clean_query,
                "prop": "extracts",
                "exintro": 1,
                "explaintext": 1,
                "exchars": 700,
                "format": "json"
            })

            pages = exact_data.get("query", {}).get("pages", {})
            page = next(iter(pages.values()), {})

            if "missing" not in page and page.get("extract"):
                results = [page]
            else:
                search_data = fetch({
                    "action": "query",
                    "generator": "search",
                    "gsrsearch": clean_query,
                    "gsrlimit": 5,
                    "prop": "extracts",
                    "exintro": 1,
                    "explaintext": 1,
                    "exchars": 700,
                    "format": "json"
                })

                pages = search_data.get("query", {}).get("pages", {})
                if not pages:
                    return "Sir, is topic par koi result nahi mila."

                words = set(clean_query.lower().split())

                def score(p):
                    title = p.get("title", "").lower()
                    title_words = set(title.split())
                    value = len(words & title_words) * 10

                    if title == clean_query.lower():
                        value += 100
                    elif title.startswith(clean_query.lower()):
                        value += 40

                    if title.startswith("views of "):
                        value -= 30

                    if title.startswith("list of "):
                        value -= 20

                    return value

                results = sorted(
                    pages.values(),
                    key=score,
                    reverse=True
                )

            page = results[0]
            title = page.get("title", "Unknown")
            extract = page.get("extract", "")

            link = (
                f"https://{language}.wikipedia.org/wiki/"
                + urllib.parse.quote(title.replace(" ", "_"))
            )

            return (
                "JARVIS Knowledge Result:\n"
                + title + "\n\n"
                + extract[:700] + "\n\n"
                + "Source: " + link
            )

        except Exception as e:
            return "Search Error: " + str(e)


    def groq_response(self, command):
        api_key = os.environ.get("GROQ_API_KEY")

        if not api_key:
            print("ERROR: GROQ_API_KEY is missing")
            return "Sir, Groq API key Render par nahi mili."

        try:
            client = OpenAI(
                api_key=api_key,
                base_url="https://api.groq.com/openai/v1"
            )

            response = client.chat.completions.create(
                model="openai/gpt-oss-120b",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are JARVIS, a powerful personal AI assistant. "
                            "Reply naturally in Hindi or Hinglish. "
                            "Give detailed and useful answers. "
                            "Help with business, coding, technology and general knowledge."
                        )
                    },
                    {"role": "user", "content": command}
                ],
                temperature=0.7,
                max_tokens=2000
            )

            answer = (response.choices[0].message.content or "").strip()
            return answer or "Sir, Groq se empty response mila."

        except Exception as e:
            print("Groq Error:", str(e))
            return "Sir, Groq AI connection mein problem hai. Render logs check karein."

    def process(self, command):
        text = command.strip().lower()

        if not text:
            return "Boliye sir, main sun raha hoon."

        if any(x in text for x in [
            "hello", "hi", "hey", "namaste"
        ]):
            return "Namaste sir! JARVIS 2.1 aapki seva mein hazir hai."

        if "jarvis" in text:
            return "Ji sir, JARVIS 2.1 online hai."

        if "time" in text or "samay" in text:
            now = datetime.datetime.now()
            return "Abhi samay hai " + now.strftime("%I:%M %p")

        if "date" in text or "tarikh" in text:
            today = datetime.datetime.now()
            return "Aaj ki tarikh hai " + today.strftime("%d-%m-%Y")

        if any(x in text for x in [
            "tumhara naam", "your name"
        ]):
            return "Mera naam JARVIS hai."

        if any(x in text for x in [
            "kaise ho", "how are you"
        ]):
            return "Main bilkul theek hoon sir. Aap bataiye?"

        if any(x in text for x in [
            "thank you", "thanks", "dhanyawad"
        ]):
            return "Aapka swagat hai sir."

        if any(x in text for x in [
            "band ho jao", "shutdown", "exit"
        ]):
            return "Sir, main abhi website par online rahunga."

        if "help" in text or "madad" in text:
            return (
                "Sir, main time, date, calculation aur "
                "Wikipedia internet search mein madad kar sakta hoon."
            )

        result = self.calculate(text)

        if result is not None:
            return f"Sir, jawab hai {result}"

        query = re.sub(
            r"^(search|google|find|internet par|search karo|dhundo)\s*",
            "",
            command.strip(),
            flags=re.IGNORECASE
        )

        query = re.sub(
            r"\s*(kya hai|kaun hai|kaun hain|kya hain|ke baare mein batao|bataiye)\s*[?।.!]*$",
            "",
            query,
            flags=re.IGNORECASE
        )

        return self.groq_response(command.strip())


jarvis = Jarvis()


def ask_jarvis(command):
    return jarvis.process(command)


if __name__ == "__main__":
    print("JARVIS 2.1 Started")

    while True:
        command = input("You: ")

        if command.lower() in ["quit", "exit"]:
            break

        print("JARVIS:", ask_jarvis(command))
