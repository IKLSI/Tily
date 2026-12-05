using System.Text.Json.Nodes;
using Tily.Core.Agents;
using Xunit;

namespace Tily.Core.Tests.Agents;

public sealed class ClaudeHooksInstallerTests : IDisposable
{
    private const string Executable = "/Applications/Tily.app/Contents/Resources/backend/tily-mcp";

    private readonly string _directory = Path.Combine(Path.GetTempPath(), "tily-tests-" + Guid.NewGuid().ToString("N"));
    private readonly string _file;
    private readonly ClaudeHooksInstaller _installer;

    public ClaudeHooksInstallerTests()
    {
        _file = Path.Combine(_directory, ".claude", "settings.json");
        _installer = new ClaudeHooksInstaller(Executable, _file);
    }

    [Fact]
    public void Install_WhenFileMissing_ThenCreatesEveryEvent()
    {
        var status = _installer.Install();

        var hooks = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!.AsObject();
        Assert.True(status.Installed);
        Assert.Equal(ClaudeHooksInstaller.Events, hooks.Select(pair => pair.Key).ToList());
        Assert.Equal(Executable, hooks["Stop"]![0]!["hooks"]![0]!["command"]!.GetValue<string>());
        Assert.Equal(ClaudeHooksInstaller.HookArgument, hooks["Stop"]![0]!["hooks"]![0]!["args"]![0]!.GetValue<string>());
        Assert.Equal("AskUserQuestion", hooks["PreToolUse"]![0]!["matcher"]!.GetValue<string>());
        Assert.Null(hooks["Stop"]![0]!["matcher"]);
    }

    [Fact]
    public void Install_WhenFileMissing_ThenAddsBashGroupFilteredOnOpen()
    {
        _installer.Install();

        var bash = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!["PreToolUse"]![1]!;
        Assert.Equal("Bash", bash["matcher"]!.GetValue<string>());
        Assert.Equal(ClaudeHooksInstaller.PreviewCommandCondition, bash["hooks"]![0]!["if"]!.GetValue<string>());
    }

    [Fact]
    public void Status_WhenInstalledWithoutBashGroup_ThenFalse()
    {
        _installer.Install();
        var root = JsonNode.Parse(File.ReadAllText(_file))!;
        root["hooks"]!["PreToolUse"]!.AsArray().RemoveAt(1);
        File.WriteAllText(_file, root.ToJsonString());

        var status = _installer.Status();

        Assert.False(status.Installed);
    }

    [Fact]
    public void Install_WhenTilyGroupsExistForRemovedEvents_ThenRemovesThem()
    {
        _installer.Install();
        var root = JsonNode.Parse(File.ReadAllText(_file))!;
        var obsolete = JsonNode.Parse(root["hooks"]!["Stop"]!.ToJsonString())!;
        root["hooks"]!["SubagentStart"] = obsolete.DeepClone();
        var foreign = JsonNode.Parse("[{ \"hooks\": [{ \"type\": \"command\", \"command\": \"/usr/bin/autre\" }] }]")!;
        foreign.AsArray().Add(obsolete.AsArray()[0]!.DeepClone());
        root["hooks"]!["SubagentStop"] = foreign;
        File.WriteAllText(_file, root.ToJsonString());

        _installer.Install();

        var hooks = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!.AsObject();
        Assert.False(hooks.ContainsKey("SubagentStart"));
        Assert.Single(hooks["SubagentStop"]!.AsArray());
        Assert.Equal("/usr/bin/autre", hooks["SubagentStop"]![0]!["hooks"]![0]!["command"]!.GetValue<string>());
    }

    [Fact]
    public void Install_WhenOtherSettingsExist_ThenPreservesThemAndForeignHooks()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_file)!);
        File.WriteAllText(_file, "{ \"model\": \"opus\", \"hooks\": { \"Stop\": [ { \"hooks\": [ { \"type\": \"command\", \"command\": \"echo fin\" } ] } ] } }");

        _installer.Install();
        _installer.Install();

        var root = JsonNode.Parse(File.ReadAllText(_file))!;
        var stop = root["hooks"]!["Stop"]!.AsArray();
        Assert.Equal("opus", root["model"]!.GetValue<string>());
        Assert.Equal(2, stop.Count);
        Assert.Equal("echo fin", stop[0]!["hooks"]![0]!["command"]!.GetValue<string>());
    }

    [Fact]
    public void Install_WhenOtherTilyCopyInstalled_ThenReplacesItsHooks()
    {
        new ClaudeHooksInstaller("/Users/moi/Tily-dev/tily-mcp", _file).Install();

        _installer.Install();

        var stop = JsonNode.Parse(File.ReadAllText(_file))!["hooks"]!["Stop"]!.AsArray();
        Assert.Equal(Executable, stop.Single()!["hooks"]![0]!["command"]!.GetValue<string>());
    }

    [Fact]
    public void Status_WhenNotInstalled_ThenFalse()
    {
        var status = _installer.Status();

        Assert.False(status.Installed);
        Assert.Equal(_file, status.SettingsFile);
    }

    [Fact]
    public void Remove_WhenInstalledNextToForeignHooks_ThenKeepsOnlyForeignOnes()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_file)!);
        File.WriteAllText(_file, "{ \"model\": \"opus\", \"hooks\": { \"Stop\": [ { \"hooks\": [ { \"type\": \"command\", \"command\": \"echo fin\" } ] } ] } }");
        _installer.Install();

        var status = _installer.Remove();

        var root = JsonNode.Parse(File.ReadAllText(_file))!;
        Assert.False(status.Installed);
        Assert.Equal("opus", root["model"]!.GetValue<string>());
        Assert.Equal(["Stop"], root["hooks"]!.AsObject().Select(pair => pair.Key).ToList());
        Assert.False(_installer.Status().Installed);
    }

    [Fact]
    public void Remove_WhenOnlyTilyHooks_ThenDropsHooksKey()
    {
        _installer.Install();

        _installer.Remove();

        Assert.Null(JsonNode.Parse(File.ReadAllText(_file))!["hooks"]);
    }

    [Fact]
    public void RemoveIfPresent_WhenNoTilyHooks_ThenLeavesFileUntouched()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_file)!);
        const string content = "{ // réglages\n  \"model\": \"opus\" }";
        File.WriteAllText(_file, content);

        var removed = _installer.RemoveIfPresent();

        Assert.False(removed);
        Assert.Equal(content, File.ReadAllText(_file));
    }

    [Fact]
    public void RemoveIfPresent_WhenTilyHooksInstalled_ThenRemovesThem()
    {
        _installer.Install();

        var removed = _installer.RemoveIfPresent();

        Assert.True(removed);
        Assert.Null(JsonNode.Parse(File.ReadAllText(_file))!["hooks"]);
    }

    [Fact]
    public void Install_WhenFileInvalid_ThenThrowsFrenchMessage()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_file)!);
        File.WriteAllText(_file, "{ oops");

        var exception = Assert.Throws<InvalidOperationException>(() => _installer.Install());

        Assert.StartsWith($"Le fichier {_file} est illisible", exception.Message);
    }

    public void Dispose()
    {
        if (Directory.Exists(_directory))
        {
            Directory.Delete(_directory, true);
        }
    }
}
