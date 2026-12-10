
import datetime
import re
import ast
import operator

class Jarvis:

    def __init__(self):
        self.name = "JARVIS"
        self.version = "1.0"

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

    def process(self, command):
        text = command.strip().lower()

        if not text:
            return "Boliye sir, main sun raha hoon."

        if any(x in text for x in ["hello", "hi", "hey", "namaste"]):
            return "Namaste sir! JARVIS aapki seva mein hazir hai."

        if "jarvis" in text:
            return "Ji sir, main online hoon."

        if "time" in text or "samay" in text:
            now = datetime.datetime.now()
            return "Abhi samay hai " + now.strftime("%I:%M %p")

        if "date" in text or "tarikh" in text:
            today = datetime.datetime.now()
            return "Aaj ki tarikh hai " + today.strftime("%d-%m-%Y")

        if any(x in text for x in ["tumhara naam", "your name"]):
            return "Mera naam JARVIS hai."

        if any(x in text for x in ["kaise ho", "how are you"]):
            return "Main bilkul theek hoon sir. Aap bataiye?"

        if any(x in text for x in ["thank you", "thanks", "dhanyawad"]):
            return "Aapka swagat hai sir."

        if any(x in text for x in ["band ho jao", "shutdown", "exit"]):
            return "Sir, main abhi website par online rahunga."

        if "help" in text or "madad" in text:
            return (
                "Sir, main time, date, calculation aur "
                "basic commands mein madad kar sakta hoon."
            )

        if any(x in text for x in ["kitna hota hai", "calculate", "plus", "multiply"]):
            result = self.calculate(text)
            if result is not None:
                return f"Sir, iska jawab hai {result}"

        # Direct mathematical expressions
        result = self.calculate(text)
        if result is not None:
            return f"Sir, jawab hai {result}"

        return (
            "Sir, maine aapki baat suni: "
            + command
            + ". Is command ke liye mujhe abhi aur training chahiye."
        )


jarvis = Jarvis()


def ask_jarvis(command):
    return jarvis.process(command)


if __name__ == "__main__":
    print("JARVIS Started")
    while True:
        command = input("You: ")
        if command.lower() in ["quit", "exit"]:
            break
        print("JARVIS:", ask_jarvis(command))

