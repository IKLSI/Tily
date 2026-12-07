using System.ComponentModel;
using System.Diagnostics;
using System.Text;
using Tily.Core.Shell;
using Tily.Core.Terminal;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Terminal;

[Collection(TerminalCollection.Name)]
public sealed class TerminalManagerTests : IDisposable
{
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan StopTimeout = TimeSpan.FromSeconds(10);
    private const string Escape = "\u001b";

    private readonly TemporaryDirectory _integration = new("tily-integration");
    private readonly string _home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);

    [MacFact]
    public async Task Start_WhenZsh_ThenReportsCurrentDirectoryAndInjectsPaneVariable()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var (session, output, reported) = await StartAsync(manager, "pane-test", ShellCatalog.DefaultShellId);

        session.Write(Encoding.UTF8.GetBytes("print -r -- \"TILYVAR|$TILY_PANE_ID|FIN\"\r"));
        await WaitForAsync(() => Text(output).Contains("TILYVAR|pane-test|FIN"));

        Assert.Equal(Path.TrimEndingDirectorySeparator(_home), Path.TrimEndingDirectorySeparator(reported));
    }

    [MacFact]
    public async Task Start_WhenBuildServersNonPersistent_ThenShellSeesBuildVariables()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        manager.UpdateSettings(new TerminalSettingsModel(true));
        var (session, output, _) = await StartAsync(manager, "pane-build", ShellCatalog.DefaultShellId);

        session.Write(Encoding.UTF8.GetBytes("print -r -- \"BUILD|$MSBUILDDISABLENODEREUSE|$DOTNET_CLI_USE_MSBUILD_SERVER|$UseSharedCompilation|FIN\"\r"));
        await WaitForAsync(() => Text(output).Contains("BUILD|1|0|false|FIN"));
    }

    [MacFact]
    public async Task Resize_WhenZshRunning_ThenShellSeesStartAndNewSize()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var (session, output, _) = await StartAsync(manager, "pane-size", ShellCatalog.DefaultShellId);

        session.Write(Encoding.UTF8.GetBytes("print -r -- \"SIZE|$(stty size)|FIN\"\r"));
        await WaitForAsync(() => Text(output).Contains("SIZE|30 100|FIN"));

        session.Resize(120, 40);
        session.Write(Encoding.UTF8.GetBytes("print -r -- \"SIZE|$(stty size)|FIN\"\r"));
        await WaitForAsync(() => Text(output).Contains("SIZE|40 120|FIN"));
    }

    [MacFact]
    public async Task Write_WhenZshRunsCommand_ThenAnnouncesExecutionEndAndPrompt()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var (session, output, _) = await StartAsync(manager, "pane-osc", ShellCatalog.DefaultShellId);
        var command = Convert.ToBase64String(Encoding.UTF8.GetBytes("false"));

        session.Write(Encoding.UTF8.GetBytes("false\r"));

        await WaitForAsync(() => Text(output).Contains($"{Escape}]6973;exec;{command}{Escape}\\"));
        await WaitForAsync(() => Text(output).Contains($";0;{command}{Escape}\\") && Text(output).Contains($"{Escape}]6973;done;"));
        Assert.Contains($"{Escape}]6973;prompt;", Text(output));
    }

    [MacFact]
    public async Task Start_WhenBash_ThenReportsCurrentDirectoryAndCommandEnd()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var (session, output, reported) = await StartAsync(manager, "pane-bash", ShellCatalog.BashShellId);
        var command = Convert.ToBase64String(Encoding.UTF8.GetBytes("true"));

        session.Write(Encoding.UTF8.GetBytes("true\r"));

        await WaitForAsync(() => Text(output).Contains($";1;{command}{Escape}\\"));
        Assert.Equal(Path.TrimEndingDirectorySeparator(_home), Path.TrimEndingDirectorySeparator(reported));
    }

    [MacFact]
    public async Task Stop_WhenChildProcessesRunning_ThenNoneSurvive()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var (session, _, _) = await StartAsync(manager, "pane-job", ShellCatalog.DefaultShellId);
        session.Write(Encoding.UTF8.GetBytes("sleep 300 & sleep 301 &\r"));
        await WaitForAsync(() => session.ProcessIds(new ProcessSnapshotIndex(ProcessTree.Snapshot())).Count >= 3);
        var processes = session.ProcessIds(new ProcessSnapshotIndex(ProcessTree.Snapshot())).Select(OpenProcess).OfType<Process>().ToList();

        manager.Stop("pane-job");

        try
        {
            Assert.All(processes, process => Assert.True(process.WaitForExit(StopTimeout), $"Processus {process.Id} encore vivant après l’arrêt du pane."));
        }
        finally
        {
            processes.ForEach(process => process.Dispose());
        }
    }

    [MacFact]
    public async Task Activity_WhenProgramRunning_ThenListsItWithoutTheShell()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var (session, _, _) = await StartAsync(manager, "pane-activity", ShellCatalog.DefaultShellId);

        session.Write(Encoding.UTF8.GetBytes("sleep 300\r"));
        await WaitForAsync(() => RunsSleep(manager, "pane-activity"));
        var activity = manager.Activity(["pane-activity"]).Single();

        Assert.Equal("pane-activity", activity.PaneId);
        Assert.DoesNotContain("zsh", activity.Processes);
    }

    [MacFact]
    public async Task Write_WhenCtrlC_ThenInterruptsForegroundProgram()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var (session, _, _) = await StartAsync(manager, "pane-ctrl-c", ShellCatalog.DefaultShellId);
        session.Write(Encoding.UTF8.GetBytes("sleep 300\r"));
        await WaitForAsync(() => RunsSleep(manager, "pane-ctrl-c"));

        session.Write(Encoding.UTF8.GetBytes("\u0003"));

        Assert.True(await EventuallyAsync(() => !RunsSleep(manager, "pane-ctrl-c")), "Ctrl + C n’a pas interrompu le programme du pane.");
    }

    [MacFact]
    public async Task Write_WhenShellExits_ThenReportsExitCode()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);
        var exited = new TaskCompletionSource<uint>();
        manager.Exited += (_, code) => exited.TrySetResult(code);
        var (session, _, _) = await StartAsync(manager, "pane-exit", ShellCatalog.DefaultShellId);

        session.Write(Encoding.UTF8.GetBytes("exit 3\r"));

        Assert.Equal(3u, await exited.Task.WaitAsync(Timeout));
    }

    [MacFact]
    public void MergeEnvironment_WhenLaunchAndBuildVariablesShareAKey_ThenBuildVariableWins()
    {
        var launch = new Dictionary<string, string> { ["UseSharedCompilation"] = "true", ["ZDOTDIR"] = "/tmp/zsh" };

        var environment = TerminalManager.MergeEnvironment(launch, new TerminalSettingsModel(true));

        Assert.Equal(("false", "/tmp/zsh", "1"), (environment["UseSharedCompilation"], environment["ZDOTDIR"], environment["MSBUILDDISABLENODEREUSE"]));
    }

    [MacFact]
    public void MergeEnvironment_WhenBuildSettingDisabled_ThenKeepsLaunchEnvironmentOnly()
    {
        var launch = new Dictionary<string, string> { ["ZDOTDIR"] = "/tmp/zsh" };

        var environment = TerminalManager.MergeEnvironment(launch, TerminalSettingsModel.Default);

        Assert.Equal(["ZDOTDIR"], environment.Keys);
    }

    [MacFact]
    public void Activity_WhenPaneUnknown_ThenReportsNothing()
    {
        using var manager = new TerminalManager(integrationDirectory: _integration.Path);

        var activity = manager.Activity(["pane-inconnu"]);

        Assert.Empty(activity);
    }

    private async Task<(TerminalSession Session, StringBuilder Output, string Directory)> StartAsync(TerminalManager manager, string paneId, string shellId)
    {
        var directory = new TaskCompletionSource<string>();
        var output = new StringBuilder();
        manager.CurrentDirectoryChanged += (pane, path) =>
        {
            if (pane == paneId)
            {
                directory.TrySetResult(path);
            }
        };
        manager.OutputReceived += (pane, data) =>
        {
            if (pane == paneId)
            {
                lock (output)
                {
                    output.Append(Encoding.UTF8.GetString(data.Span));
                }
            }
        };
        var session = manager.Start(paneId, shellId, _home, 100, 30);
        return (session, output, await directory.Task.WaitAsync(Timeout));
    }

    private static string Text(StringBuilder output)
    {
        lock (output)
        {
            return output.ToString();
        }
    }

    private static Task WaitForAsync(Func<bool> condition) => Eventually.UntilAsync(condition, Timeout);

    private static Task<bool> EventuallyAsync(Func<bool> condition) => Eventually.HoldsWithinAsync(condition, Timeout);

    private static bool RunsSleep(TerminalManager manager, string paneId) =>
        manager.Activity([paneId]).Any(activity => activity.Processes.Contains("sleep"));

    private static Process? OpenProcess(int processId)
    {
        try
        {
            return Process.GetProcessById(processId);
        }
        catch (Exception exception) when (exception is ArgumentException or InvalidOperationException or Win32Exception)
        {
            return null;
        }
    }

    public void Dispose() => _integration.Dispose();
}
