using System.Net;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using Tily.Core.Updates;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Updates;

public sealed class UpdateClientTests : IDisposable
{
    private static readonly byte[] Installer = Encoding.UTF8.GetBytes("faux installeur de Tily");
    private readonly TemporaryDirectory _directory = new();

    private static UpdateAssetModel AssetWith(string sha256) =>
        new("Tily-1.4.0-arm64.dmg", ReleaseParser.DownloadPrefix + "v1.4.0/Tily-1.4.0-arm64.dmg", Installer.Length, sha256);

    private static UpdateClient ClientAnswering(HttpStatusCode status, byte[] content) =>
        new(new HttpClient(new FixedHandler(status, content)));

    [Fact]
    public async Task LatestAsync_WhenGitHubAnswers_ThenParsesRelease()
    {
        var installer = $"Tily-1.4.0-{(RuntimeInformation.OSArchitecture == Architecture.Arm64 ? "arm64" : "x64")}.dmg";
        var client = ClientAnswering(HttpStatusCode.OK, Encoding.UTF8.GetBytes(ReleaseParserTests.ReleaseJson(assetName: installer)));

        var release = await client.LatestAsync(CancellationToken.None);

        Assert.Equal("1.4.0", release.Version);
    }

    [Fact]
    public async Task HistoryAsync_WhenGitHubAnswers_ThenParsesReleases()
    {
        var client = ClientAnswering(HttpStatusCode.OK, Encoding.UTF8.GetBytes($"[{ReleaseParserTests.ReleaseJson()}]"));

        var history = await client.HistoryAsync(CancellationToken.None);

        Assert.Equal(["1.4.0"], history.Select(release => release.Version));
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound, "Aucune version de Tily n’est publiée sur GitHub.")]
    [InlineData(HttpStatusCode.Forbidden, "GitHub limite le nombre de vérifications : réessayez dans une heure.")]
    [InlineData(HttpStatusCode.InternalServerError, "GitHub a répondu 500 (InternalServerError).")]
    public async Task LatestAsync_WhenGitHubRefuses_ThenFailsInFrench(HttpStatusCode status, string expected)
    {
        var client = ClientAnswering(status, []);

        var exception = await Assert.ThrowsAsync<UpdateException>(() => client.LatestAsync(CancellationToken.None));

        Assert.Equal(expected, exception.Message);
    }

    [Fact]
    public async Task DownloadAsync_WhenDigestMatches_ThenWritesInstallerAndReportsProgress()
    {
        var client = ClientAnswering(HttpStatusCode.OK, Installer);
        long reported = 0;

        var path = await client.DownloadAsync(AssetWith(Convert.ToHexStringLower(SHA256.HashData(Installer))), _directory.Path, (received, _) => reported = received, CancellationToken.None);

        Assert.Equal(Installer, File.ReadAllBytes(path));
        Assert.Equal(Installer.Length, reported);
    }

    [Fact]
    public async Task DownloadAsync_WhenDigestDiffers_ThenDeletesFileAndFails()
    {
        var client = ClientAnswering(HttpStatusCode.OK, Installer);

        var exception = await Assert.ThrowsAsync<UpdateException>(() => client.DownloadAsync(AssetWith(new string('0', 64)), _directory.Path, (_, _) => { }, CancellationToken.None));

        Assert.StartsWith("L’installeur téléchargé ne correspond pas à l’empreinte SHA-256 publiée", exception.Message);
        Assert.Empty(Directory.GetFiles(_directory.Path));
    }

    [Fact]
    public void Clean_WhenDownloadsRemain_ThenDeletesThem()
    {
        Directory.CreateDirectory(_directory.Path);
        File.WriteAllText(Path.Combine(_directory.Path, "Tily-1.3.0-arm64.dmg"), "ancien");

        UpdateClient.Clean(_directory.Path);

        Assert.Empty(Directory.GetFiles(_directory.Path));
    }

    public void Dispose() => _directory.Dispose();

    private sealed class FixedHandler(HttpStatusCode status, byte[] content) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(new HttpResponseMessage(status) { Content = new ByteArrayContent(content) });
    }
}
