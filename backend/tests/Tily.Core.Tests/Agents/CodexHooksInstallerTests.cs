using System.Text.Json.Nodes;
using Tily.Core.Agents;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Agents;

public sealed class CodexHooksInstallerTests : IDisposable
{
    private const string Executable = "/Applications/Tily.app/Contents/Resources/backend/tily-mcp";
    private const string Command = "'/Applications/Tily.app/Contents/Resources/backend/tily-mcp' hook codex";

    private readonly TemporaryDirectory _directory = new();
    private readonly string _file;
    private readonly CodexHooksInstaller _installer;

    public CodexHooksInstallerTests()
    {
        _file = Path.Combine(_directory.Path, ".codex", "hooks.json");
        _installer = new CodexHooksInstaller(Executable, _file);
    }

    [Fact]
    public void Install_WhenFileMissing_ThenCreatesEveryEventWithQuotedCommand()
    {
        var status = _installer.Install();

        var hooks = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!.AsObject();
        Assert.True(status.Installed);
        Assert.Equal(CodexHooksInstaller.Events, hooks.Select(pair => pair.Key).ToList());
        Assert.Equal(Command, hooks["Stop"]![0]!["hooks"]![0]!["command"]!.GetValue<string>());
    }

    [Fact]
    public void Status_WhenNotInstalled_ThenFalse()
    {
        var status = _installer.Status();

        Assert.False(status.Installed);
    }

    [MacFact]
    public void Install_WhenForeignHooksExist_ThenPreservesThem()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_file)!);
        File.WriteAllText(_file, "{ \"hooks\": { \"Stop\": [ { \"hooks\": [ { \"type\": \"command\", \"command\": \"say fini\" } ] } ] } }");

        _installer.Install();

        var stop = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!["Stop"]!.AsArray();
        Assert.Equal(["say fini", Command], stop.Select(group => group!["hooks"]![0]!["command"]!.GetValue<string>()).ToList());
    }

    [MacFact]
    public void Install_WhenOtherTilyCopyInstalled_ThenReplacesItsHooks()
    {
        new CodexHooksInstaller("/Users/moi/Ancien Tily/tily-mcp", _file).Install();

        _installer.Install();

        var stop = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!["Stop"]!.AsArray();
        Assert.Equal(Command, stop.Single()!["hooks"]![0]!["command"]!.GetValue<string>());
    }

    [MacFact]
    public void Remove_WhenInstalledNextToForeignHooks_ThenKeepsOnlyForeignOnes()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_file)!);
        File.WriteAllText(_file, "{ \"hooks\": { \"Stop\": [ { \"hooks\": [ { \"type\": \"command\", \"command\": \"say fini\" } ] } ] } }");
        _installer.Install();

        _installer.Remove();

        var hooks = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!.AsObject();
        Assert.Equal(["Stop"], hooks.Select(pair => pair.Key).ToList());
    }

    public void Dispose() => _directory.Dispose();
}
