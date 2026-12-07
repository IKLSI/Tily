using Tily.Core.Worktrees;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Worktrees;

public sealed class DatabaseConfigTests : IDisposable
{
    private readonly TemporaryDirectory _root = new("tily-db");

    public DatabaseConfigTests() => Directory.CreateDirectory(_root.Path);

    [Fact]
    public void Parse_WhenHostKey_ThenPostgreSql()
    {
        var info = DatabaseInfoModel.Parse("Host=localhost;Port=5433;Database=app_local;Username=app;Password=secret", "a.json", "DefaultConnection");

        Assert.Equal((DatabaseProvider.PostgreSql, "app_local", "5433", "app"), (info!.Provider, info.SourceDb, info.Port, info.User));
    }

    [Fact]
    public void Parse_WhenInitialCatalog_ThenNull()
    {
        var info = DatabaseInfoModel.Parse(@"Data Source=.\SQLEXPRESS;Initial Catalog=Gestion;Integrated Security=SSPI", "Web.config", "DomainContext");

        Assert.Null(info);
    }

    [Fact]
    public void Parse_WhenServerAndUsername_ThenPostgreSql()
    {
        var info = DatabaseInfoModel.Parse("Server=db;Database=app;Username=app", "a.json", null);

        Assert.Equal(DatabaseProvider.PostgreSql, info!.Provider);
    }

    [Fact]
    public void Parse_WhenNoDatabase_ThenNull()
    {
        var info = DatabaseInfoModel.Parse("Host=localhost;Username=app", "a.json", null);

        Assert.Null(info);
    }

    [Fact]
    public void Locate_WhenJsonHasComments_ThenReadsDefaultConnection()
    {
        Write("server/Api/appsettings.json", "{\n  // commentaire\n  \"ConnectionStrings\": { /* bloc */ \"Autre\": \"Host=x;Database=autre\", \"DefaultConnection\": \"Host=localhost;Database=principale\", },\n}");

        var info = DatabaseConfigLocator.Locate(_root.Path);

        Assert.Equal(("principale", "DefaultConnection"), (info!.SourceDb, info.ConnKey));
    }

    [Fact]
    public void Locate_WhenDevelopmentAndBaseFiles_ThenPrefersDevelopment()
    {
        Write("Api/appsettings.json", "{ \"ConnectionStrings\": { \"DefaultConnection\": \"Host=h;Database=base\" } }");
        Write("Api/appsettings.Development.json", "{ \"ConnectionStrings\": { \"DefaultConnection\": \"Host=h;Database=dev\" } }");

        var info = DatabaseConfigLocator.Locate(_root.Path);

        Assert.Equal("dev", info!.SourceDb);
    }

    [Fact]
    public void Locate_WhenOnlyInIgnoredFolders_ThenNull()
    {
        Write("node_modules/pkg/appsettings.json", "{ \"ConnectionStrings\": { \"DefaultConnection\": \"Host=h;Database=ignoree\" } }");
        Write("Api/bin/Debug/appsettings.json", "{ \"ConnectionStrings\": { \"DefaultConnection\": \"Host=h;Database=ignoree\" } }");

        var info = DatabaseConfigLocator.Locate(_root.Path);

        Assert.Null(info);
    }

    [Fact]
    public void Locate_WhenWebConfig_ThenReadsDomainContext()
    {
        Write("Site/Web.config", "<configuration><connectionStrings><add name=\"Logs\" connectionString=\"Server=s;Database=Logs;Username=u\" /><add name=\"DomainContext\" connectionString=\"Server=s;Database=Metier;Username=u;Password=p\" /></connectionStrings></configuration>");

        var info = DatabaseConfigLocator.Locate(_root.Path);

        Assert.Equal(("Metier", DatabaseProvider.PostgreSql), (info!.SourceDb, info.Provider));
    }

    [Fact]
    public void Rewrite_WhenPostgreSql_ThenReplacesDatabaseAndEnvironment()
    {
        var config = Write("Api/appsettings.Development.json", "{ \"ConnectionStrings\": { \"DefaultConnection\": \"Host=h;Database=app;Username=u\" } }");
        Write(".env", "PROJECT_NAME=app\r\nPOSTGRES_DB=app\r\nAUTRE=1\r\n");
        var info = DatabaseConfigLocator.Locate(_root.Path)!;

        ConnectionRewriter.Rewrite(info, "app_vue", _root.Path);

        Assert.Equal(("{ \"ConnectionStrings\": { \"DefaultConnection\": \"Host=h;Database=app_vue;Username=u\" } }", "PROJECT_NAME=app\r\nPOSTGRES_DB=app_vue\r\nAUTRE=1\r\n"), (File.ReadAllText(config), File.ReadAllText(Path.Combine(_root.Path, ".env"))));
    }

    [Theory]
    [InlineData("Feat-Vue.Git", "feat_vue_git")]
    [InlineData("__", "wt")]
    [InlineData("é", "wt")]
    public void Slug_WhenNameHasForbiddenCharacters_ThenSanitizes(string value, string expected)
    {
        var slug = DatabaseNames.Slug(value);

        Assert.Equal(expected, slug);
    }

    [Fact]
    public void Target_WhenPostgreSqlNameTooLong_ThenTruncatesTo63()
    {
        var info = new DatabaseInfoModel(DatabaseProvider.PostgreSql, new string('a', 60), null, null, null, null, "a.json", null);

        var target = DatabaseNames.Target(info, "feat/vue");

        Assert.Equal(63, target.Length);
    }

    [Fact]
    public void Identifiers_WhenNameHasDelimiters_ThenEscapesThem()
    {
        var quoted = (DatabaseNames.PostgreSqlIdentifier("a\"b"), DatabaseNames.Literal("a'b"));

        Assert.Equal(("\"a\"\"b\"", "'a''b'"), quoted);
    }

    private string Write(string relativePath, string content)
    {
        var path = Path.Combine(_root.Path, relativePath);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path, content);
        return path;
    }

    public void Dispose() => _root.Dispose();
}
