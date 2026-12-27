using System.Net.Sockets;
using Tily.Core.Mcp;
using Xunit;

namespace Tily.Core.Tests.Mcp;

public sealed class McpStaleSocketTests
{
    [Fact]
    public void StartReplacesTheSocketLeftByAKilledInstance()
    {
        var pipeName = "tily-mcp-test-" + Guid.NewGuid().ToString("N")[..12];
        var path = Path.Combine(Path.GetTempPath(), "CoreFxPipe_" + pipeName);
        using (var abandoned = new Socket(AddressFamily.Unix, SocketType.Stream, ProtocolType.Unspecified))
        {
            abandoned.Bind(new UnixDomainSocketEndPoint(path + ".x"));
            abandoned.Listen();
            File.Move(path + ".x", path);
        }

        using var server = new McpPipeServer(pipeName, (_, _) => Task.FromResult(McpPipeResponseModel.Failure(McpPipe.Unreadable)));

        server.Start();

        using var client = new Socket(AddressFamily.Unix, SocketType.Stream, ProtocolType.Unspecified);
        client.Connect(new UnixDomainSocketEndPoint(path));
        Assert.True(client.Connected);
    }
}
