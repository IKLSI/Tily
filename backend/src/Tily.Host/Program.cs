using System.Runtime.InteropServices;
using Tily.Core.Agents;
using Tily.Core.Mcp;
using Tily.Host;
using Tily.Host.Bridge;

const string RemoveClaudeHooksArgument = "--remove-claude-hooks";

if (args.Contains(RemoveClaudeHooksArgument, StringComparer.Ordinal))
{
    RemoveClaudeIntegration();
    return 0;
}

var dataDirectory = ResolveDataDirectory();
var channel = new StdioChannel();
using var loop = new HostLoop(exception => Console.Error.WriteLine(exception));
using var termination = PosixSignalRegistration.Create(PosixSignal.SIGTERM, context =>
{
    context.Cancel = true;
    loop.TryEnqueue(loop.Stop);
});
using (var bridge = new HostBridge(loop, dataDirectory, channel.Send, channel.SendUtf8Line))
{
    channel.Listen(line => loop.TryEnqueue(() => bridge.Receive(line)), () => loop.TryEnqueue(loop.Stop));
    bridge.Start();
    loop.Run();
}

return 0;

static string ResolveDataDirectory()
{
    var directory = McpEndpoint.DataDirectoryFromEnvironment();
    if (!string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(McpEndpoint.DataDirectoryVariable)))
    {
        Environment.SetEnvironmentVariable(McpEndpoint.DataDirectoryVariable, directory);
    }

    Directory.CreateDirectory(directory);
    return directory;
}

static void RemoveClaudeIntegration()
{
    try
    {
        new ClaudeHooksInstaller(McpExecutable.DefaultPath()).RemoveIfPresent();
    }
    catch (Exception exception) when (exception is InvalidOperationException or IOException or UnauthorizedAccessException)
    {
    }

    try
    {
        ClaudeMcpInstaller.Default().RemoveIfPresent();
    }
    catch (Exception exception) when (exception is InvalidOperationException or IOException or UnauthorizedAccessException)
    {
    }
}
