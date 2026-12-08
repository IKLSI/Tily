using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Core.Agents;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Agents;

public sealed class AgentHookHandlerTests : IDisposable
{
    private const string PaneId = "pane-hook";

    private readonly TemporaryDirectory _directory = new();
    private readonly string _home;
    private readonly AgentHookHandler _handler;

    public AgentHookHandlerTests()
    {
        _home = Path.Combine(_directory.Path, "maison");
        _handler = new AgentHookHandler(PaneId, _directory.Path, _home);
    }

    [Fact]
    public void Handle_WhenBashPermissionRequested_ThenWritesCommandAsDetail()
    {
        var state = Run("{ \"hook_event_name\": \"PermissionRequest\", \"tool_name\": \"Bash\", \"tool_input\": { \"command\": \"git push --force origin main\", \"description\": \"Pousser\" } }");

        Assert.Equal("Autorisation : Bash", state["message"]!.GetValue<string>());
        Assert.Equal("git push --force origin main", state["detail"]!.GetValue<string>());
    }

    [Theory]
    [InlineData("PreToolUse")]
    [InlineData("PermissionRequest")]
    public void Handle_WhenQuestionAsked_ThenWritesFirstQuestionAsMessageWithAccents(string eventName)
    {
        var state = Run($"{{ \"hook_event_name\": \"{eventName}\", \"tool_name\": \"AskUserQuestion\", \"tool_input\": {{ \"questions\": [ {{ \"question\": \"Quelle stratégie adopter à l’étape 2 ?\" }} ] }} }}");

        Assert.Equal("Quelle stratégie adopter à l’étape 2 ?", state["message"]!.GetValue<string>());
    }

    [Fact]
    public void Handle_WhenUnknownToolPermissionRequested_ThenWritesInputAsJson()
    {
        var state = Run("{ \"hook_event_name\": \"PermissionRequest\", \"tool_name\": \"mcp__jira__create\", \"tool_input\": { \"summary\": \"Bug\" } }");

        Assert.Equal("{\"summary\":\"Bug\"}", state["detail"]!.GetValue<string>());
    }

    [Fact]
    public void Handle_WhenStopped_ThenWritesLastAssistantTextFromTranscript()
    {
        Directory.CreateDirectory(_directory.Path);
        var transcript = Path.Combine(_directory.Path, "session.jsonl");
        File.WriteAllLines(transcript,
        [
            "{\"type\":\"user\",\"message\":{\"role\":\"user\",\"content\":\"Corrige le bug\"}}",
            "{\"isSidechain\":false,\"message\":{\"role\":\"assistant\",\"content\":[{\"type\":\"text\",\"text\":\"Le bug est corrigé et testé.\"}]},\"type\":\"assistant\"}",
            "{\"isSidechain\":true,\"message\":{\"role\":\"assistant\",\"content\":[{\"type\":\"text\",\"text\":\"Sous-agent\"}]},\"type\":\"assistant\"}",
            "{\"isSidechain\":false,\"message\":{\"role\":\"assistant\",\"content\":[{\"type\":\"tool_use\",\"name\":\"Bash\"}]},\"type\":\"assistant\"}"
        ], new UTF8Encoding(false));

        var state = Run(JsonSerializer.Serialize(new Dictionary<string, string> { ["hook_event_name"] = "Stop", ["transcript_path"] = transcript }));

        Assert.Equal("done", state["state"]!.GetValue<string>());
        Assert.Equal("Le bug est corrigé et testé.", state["detail"]!.GetValue<string>());
    }

    [Fact]
    public void Handle_WhenStoppedWithLastAssistantMessage_ThenPrefersIt()
    {
        var state = Run("{ \"hook_event_name\": \"Stop\", \"last_assistant_message\": \"Terminé : 3 fichiers modifiés.\", \"transcript_path\": \"/absent.jsonl\" }");

        Assert.Equal("Terminé : 3 fichiers modifiés.", state["detail"]!.GetValue<string>());
    }

    [Fact]
    public void Handle_WhenWaitingNotificationAfterPermissionRequest_ThenKeepsPermissionMessage()
    {
        Run("{ \"hook_event_name\": \"PermissionRequest\", \"tool_name\": \"Bash\", \"tool_input\": { \"command\": \"rm -rf dist\" } }");

        var state = Run("{ \"hook_event_name\": \"Notification\", \"notification_type\": \"permission_prompt\" }");

        Assert.Equal("Autorisation : Bash", state["message"]!.GetValue<string>());
    }

    [Fact]
    public void Handle_WhenSessionEnds_ThenDeletesStateFile()
    {
        Run("{ \"hook_event_name\": \"UserPromptSubmit\" }");

        _handler.Handle("{ \"hook_event_name\": \"SessionEnd\" }");

        Assert.False(File.Exists(_handler.StateFile));
    }

    [Fact]
    public void Handle_WhenClaudeOpensHtmlWithHomePath_ThenRequestsPreviewAndDeniesCommand()
    {
        var page = Page(Path.Combine("maison", "relecture.html"));

        var output = _handler.Handle(OpenPayload("open ~/relecture.html", "/"));

        Assert.Equal("deny", JsonNode.Parse(output!)!["hookSpecificOutput"]!["permissionDecision"]!.GetValue<string>());
        Assert.Equal(page, RequestedPaths().Single());
    }

    [Fact]
    public void Handle_WhenClaudeOpensRelativeHtmlWithApplication_ThenResolvesItFromWorkingDirectory()
    {
        var page = Page("plan.html");

        _handler.Handle(OpenPayload("open -a \"Google Chrome\" plan.html", _directory.Path));

        Assert.Equal(page, RequestedPaths().Single());
    }

    [Theory]
    [InlineData("open rapport.pdf")]
    [InlineData("open absent.html")]
    [InlineData("echo \"open plan.html\"")]
    [InlineData("git status # ; open plan.html")]
    [InlineData("cat > notes.md <<'EOF'\nopen plan.html\nEOF")]
    public void Handle_WhenCommandOpensNoPageToPreview_ThenLetsItRun(string command)
    {
        Page("plan.html");
        Page("rapport.pdf");

        var output = _handler.Handle(OpenPayload(command, _directory.Path));

        Assert.Equal((null, 0), (output, RequestedPaths().Count));
    }

    [Fact]
    public void Handle_WhenCompoundCommandOpensHtmlAfterCd_ThenPreviewsItFromThatFolder()
    {
        var page = Page(Path.Combine("Projet Terminal", "b.html"));

        var output = _handler.Handle(OpenPayload("cd \"Projet Terminal\" && git check-ignore -q x ; open \"b.html\"", _directory.Path));

        Assert.Equal(page, RequestedPaths().Single());
        Assert.EndsWith("relance le reste de la commande sans ce `open`.", Reason(output));
    }

    [Theory]
    [InlineData("git status ; open \"{page}\"")]
    [InlineData("open \"plan.html\" && echo ok")]
    [InlineData("echo ok 2>&1 || open plan.html")]
    [InlineData("cat > notes.md <<-EOF\n\topen rapport.html\n\tEOF\nopen plan.html")]
    public void Handle_WhenCompoundCommandOpensExistingHtml_ThenPreviewsItAndDeniesCommand(string command)
    {
        var page = Page("plan.html");

        var output = _handler.Handle(OpenPayload(command.Replace("{page}", page), _directory.Path));

        Assert.Equal(page, RequestedPaths().Single());
        Assert.Equal("deny", JsonNode.Parse(output!)!["hookSpecificOutput"]!["permissionDecision"]!.GetValue<string>());
    }

    [Fact]
    public void Handle_WhenCompoundCommandOpensHtmlNotYetGenerated_ThenDeniesWithStandaloneOpenToRun()
    {
        var page = Path.Combine(_directory.Path, "rapport.html");

        var output = _handler.Handle(OpenPayload("node build.js && open \"rapport.html\"", _directory.Path));

        Assert.Empty(RequestedPaths());
        Assert.Contains($"puis lance `open \"{page}\"` seul", Reason(output));
    }

    private string Page(string name)
    {
        var path = Path.Combine(_directory.Path, name);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path, "<h1>Plan</h1>");
        return path;
    }

    private static string OpenPayload(string command, string workingDirectory) =>
        JsonSerializer.Serialize(new { hook_event_name = "PreToolUse", tool_name = "Bash", cwd = workingDirectory, tool_input = new { command } });

    private static string Reason(string? output) =>
        JsonNode.Parse(output!)!["hookSpecificOutput"]!["permissionDecisionReason"]!.GetValue<string>();

    private string PreviewDirectory => new PreviewRequestRepository(_directory.Path).Directory;

    private List<string> RequestedPaths() =>
        Directory.Exists(PreviewDirectory)
            ? Directory.EnumerateFiles(PreviewDirectory, "*.json").Select(file => JsonNode.Parse(File.ReadAllText(file, Encoding.UTF8))!["path"]!.GetValue<string>()).ToList()
            : [];

    [Fact]
    public void TailLines_WhenLineExceedsChunkSize_ThenReturnsItWhole()
    {
        Directory.CreateDirectory(_directory.Path);
        var path = Path.Combine(_directory.Path, "long.jsonl");
        var longLine = new string('x', 100 * 1024);
        File.WriteAllText(path, "premiere\n" + longLine + "\nderniere\n");

        var lines = AgentHookInput.TailLines(path, 2);

        Assert.Equal([longLine, "derniere"], lines);
    }

    [Fact]
    public void TailLines_WhenNoFinalNewline_ThenKeepsLastLine()
    {
        Directory.CreateDirectory(_directory.Path);
        var path = Path.Combine(_directory.Path, "sansfin.jsonl");
        File.WriteAllText(path, "un\ndeux\ntrois");

        Assert.Equal(["deux", "trois"], AgentHookInput.TailLines(path, 2));
    }

    [Fact]
    public void TailLines_WhenLinesEndWithCarriageReturn_ThenTrimsThem()
    {
        Directory.CreateDirectory(_directory.Path);
        var path = Path.Combine(_directory.Path, "crlf.jsonl");
        File.WriteAllText(path, "un\r\ndeux\r\n");

        Assert.Equal(["un", "deux"], AgentHookInput.TailLines(path, 5));
    }

    [Fact]
    public void Handle_WhenCodexStops_ThenWritesCodexStateWithLastMessage()
    {
        var handler = new AgentHookHandler(PaneId, _directory.Path, _home, CodexHooksInstaller.Agent);

        handler.Handle("{ \"hook_event_name\": \"Stop\", \"last_assistant_message\": \"Tests corrigés.\" }");

        var state = JsonNode.Parse(File.ReadAllText(handler.StateFile, Encoding.UTF8))!;
        Assert.Equal(("codex", "done", "Tests corrigés."), (state["agent"]!.GetValue<string>(), state["state"]!.GetValue<string>(), state["detail"]!.GetValue<string>()));
    }

    [MacFact]
    public void Handle_WhenInterrupted_ThenWritesDoneAsInterrupted()
    {
        Run("{ \"hook_event_name\": \"UserPromptSubmit\" }");

        var state = Run("{ \"hook_event_name\": \"Interrupt\" }");

        Assert.Equal(("done", ClaudeCodeAdapter.InterruptedMessage), (state["state"]!.GetValue<string>(), state["message"]!.GetValue<string>()));
    }

    private JsonNode Run(string payload)
    {
        _handler.Handle(payload);
        return JsonNode.Parse(File.ReadAllText(_handler.StateFile, Encoding.UTF8))!;
    }

    public void Dispose() => _directory.Dispose();
}
