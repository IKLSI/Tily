using System.Collections;
using Tily.Core.Terminal;
using Xunit;

namespace Tily.Core.Tests.Terminal;

public sealed class TerminalBaseEnvironmentTests
{
    private static readonly Hashtable ResolvedProcessEnvironment = new()
    {
        ["PATH"] = "/opt/homebrew/bin:/usr/bin",
        ["NVM_DIR"] = "/Users/tily/.nvm",
        [TerminalBaseEnvironment.Variable] = """{"PATH":"/usr/bin"}""",
    };

    [Fact]
    public void Resolve_WhenLaunchEnvironmentGiven_ThenIgnoresVariablesResolvedFromLoginShell()
    {
        var environment = TerminalBaseEnvironment.Resolve("""{"PATH":"/usr/bin","HOME":"/Users/tily"}""", ResolvedProcessEnvironment);

        Assert.Equal("/usr/bin", environment["PATH"]);
        Assert.Equal("/Users/tily", environment["HOME"]);
        Assert.False(environment.ContainsKey("NVM_DIR"));
    }

    [Fact]
    public void Resolve_WhenHostRewroteTilyVariable_ThenKeepsHostValue()
    {
        var process = new Hashtable(ResolvedProcessEnvironment) { ["TILY_DATA_DIR"] = "/Users/tily/data" };

        var environment = TerminalBaseEnvironment.Resolve("""{"PATH":"/usr/bin","TILY_DATA_DIR":"data"}""", process);

        Assert.Equal("/Users/tily/data", environment["TILY_DATA_DIR"]);
    }

    [Fact]
    public void Resolve_WhenLaunchEnvironmentContainsItself_ThenRemovesIt()
    {
        var environment = TerminalBaseEnvironment.Resolve($$"""{"PATH":"/usr/bin","{{TerminalBaseEnvironment.Variable}}":"{}"}""", ResolvedProcessEnvironment);

        Assert.False(environment.ContainsKey(TerminalBaseEnvironment.Variable));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("pas du JSON")]
    public void Resolve_WhenLaunchEnvironmentMissingOrUnreadable_ThenFallsBackToProcessEnvironment(string? launchEnvironment)
    {
        var environment = TerminalBaseEnvironment.Resolve(launchEnvironment, ResolvedProcessEnvironment);

        Assert.Equal("/opt/homebrew/bin:/usr/bin", environment["PATH"]);
        Assert.Equal("/Users/tily/.nvm", environment["NVM_DIR"]);
        Assert.False(environment.ContainsKey(TerminalBaseEnvironment.Variable));
    }
}
