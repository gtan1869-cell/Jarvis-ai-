import datetime
import re
import ast
import operator
import urllib.request
import urllib.parse
import json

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

            params = urllib.parse.urlencode({
                "action": "query",
                "generator": "search",
                "gsrsearch": query,
                "gsrlimit": 3,
                "prop": "extracts",
                "exintro": 1,
                "explaintext": 1,
                "exchars": 500,
                "format": "json"
            })

            url = (
                f"https://{language}.wikipedia.org/w/api.php?"
                + params
            )

            request = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "JARVISAssistant/2.1 (personal project)"
                }
            )

            with urllib.request.urlopen(
                request, timeout=20
            ) as response:
                data = json.loads(
                    response.read().decode("utf-8")
                )

            pages = data.get("query", {}).get("pages", {})

            if not pages:
                return "Sir, is topic par koi result nahi mila."

            results = sorted(
                pages.values(),
                key=lambda p: p.get("index", 999)
            )

            answer = "JARVIS Internet Search Results:\n"

            for page in results[:3]:
                title = page.get("title", "Unknown")
                extract = page.get("extract", "")

                link = (
                    f"https://{language}.wikipedia.org/wiki/"
                    + urllib.parse.quote(
                        title.replace(" ", "_")
                    )
                )

                answer += "\n" + title + "\n"

                if extract:
                    answer += extract[:500] + "\n"

                answer += link + "\n"

            return answer

        except Exception as e:
            return "Search Error: " + str(e)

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

        return self.web_search(query)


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
